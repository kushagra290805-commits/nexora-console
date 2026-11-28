import asyncio
import httpx
import websockets
import json

import os

BASE_URL = "http://localhost:8001/api/v1"
WS_URL = "ws://localhost:8001/ws/events"
USERNAME = os.getenv("TEST_USERNAME", "")
PASSWORD = os.getenv("TEST_PASSWORD", "")

async def main():
    print("=== Phase 54.4C.4 Live Runtime Acceptance Test ===")
    
    # 1. Login to BFF
    print(f"\n1. Authenticating as {USERNAME}...")
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(f"{BASE_URL}/auth/login", json={
            "username": USERNAME,
            "password": PASSWORD
        })
        if resp.status_code != 200:
            print(f"Login failed: {resp.text}")
            return
        
        token = resp.json()["access_token"]
        print("Login successful. Received JWT.")

        # 2. Setup a disposable project
        print("\n2. Creating disposable test project...")
        headers = {"Authorization": f"Bearer {token}"}
        resp = await client.post(f"{BASE_URL}/projects", headers=headers, json={
            "name": "Live Event Sync Test Project",
            "description": "Created by automated acceptance test"
        })
        if resp.status_code not in (200, 201):
            print(f"Failed to create project: {resp.text}")
            return
        
        project = resp.json()
        project_id = project.get("id") or project.get("project_id")
        print(f"Created test project ID: {project_id}")

        try:
            # 3. Test WebSocket connection and auth
            print("\n3. Testing WebSocket Authorization and Delivery...")
            async with websockets.connect(WS_URL) as ws:
                print("Connected to WebSocket. Sending AUTH...")
                await ws.send(json.dumps({"type": "AUTH", "token": token}))
                
                # Wait for AUTH_SUCCESS
                while True:
                    auth_resp = json.loads(await ws.recv())
                    print(f"Auth response: {auth_resp}")
                    if auth_resp["type"] == "CONNECTION_ESTABLISHED":
                        break
                    elif auth_resp["type"] == "ERROR":
                        print("Auth failed.")
                        return
                
                print(f"Subscribing to project {project_id}...")
                await ws.send(json.dumps({"type": "SUBSCRIBE", "scope": "project", "id": int(project_id)}))

                # Subscribe to another arbitrary non-existent/unauthorized project to test Auth regression
                print("Testing authorization regression (subscribing to unauthorized project ID 99999)...")
                await ws.send(json.dumps({"type": "SUBSCRIBE", "scope": "project", "id": 99999}))

                # Wait for system health
                print("Waiting for SYSTEM_HEALTH broadcast...")
                while True:
                    msg_str = await asyncio.wait_for(ws.recv(), timeout=20.0)
                    msg = json.loads(msg_str)
                    print(f"Received WS message: {msg['type']}")
                    if msg["type"] == "SYSTEM_HEALTH":
                        print("Verified SYSTEM_HEALTH global broadcast.")
                        break
                    elif msg["type"] == "ERROR":
                        print(f"Received expected ERROR (Auth/Permission block): {msg}")

                # Trigger environment lifecycle event
                print("\n4. Triggering environment lifecycle transition...")
                # We can just create an environment
                resp = await client.post(f"{BASE_URL}/projects/{project_id}/environments", headers=headers, json={
                    "name": f"Test Env {project_id}",
                    "type": "development"
                })
                print(f"Create env response: {resp.status_code}")
                env_data = resp.json()
                env_id = env_data.get('id') if isinstance(env_data, dict) else env_data
                if env_id:
                    print(f"Provisioning env {env_id} to trigger event...")
                    asyncio.create_task(client.post(f"{BASE_URL}/client-environments/{env_id}/provision", headers=headers, timeout=60.0))
                
                print("Waiting for RUNTIME_EVENT from Odoo lifecycle...")
                event_received = False
                for _ in range(20):
                    msg_str = await asyncio.wait_for(ws.recv(), timeout=30.0)
                    msg = json.loads(msg_str)
                    print(f"Received WS message: {msg['type']}")
                    if msg["type"] == "RUNTIME_EVENT" and msg["payload"].get("projectId") == int(project_id):
                        print(f"Verified RUNTIME_EVENT delivery: {msg['payload']['eventType']}")
                        print(json.dumps(msg, indent=2))
                        event_received = True
                        break
                
                if not event_received:
                    print("Failed to receive RUNTIME_EVENT.")
                    
            print("\n5. Testing Disconnect and Reconnect Reconciliation...")
            # Here we test the REST API fallback history route
            resp = await client.get(f"{BASE_URL}/sessions/9999/events?since_id=0", headers=headers)
            print(f"History fetch response for dummy session: {resp.status_code}")

        finally:
            print("\n6. Cleaning up test records...")
            # We would delete the project, but we might not have a DELETE endpoint. 
            resp = await client.delete(f"{BASE_URL}/projects/{project_id}", headers=headers)
            print(f"Delete project response: {resp.status_code}")
            
    print("\n=== Test Complete ===")

if __name__ == "__main__":
    asyncio.run(main())
