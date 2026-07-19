import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List, Set
from adapters.odoo_client import get_odoo_client
from adapters.session_adapter import SessionAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
        # Send initial connection success
        await websocket.send_json({
            "type": "CONNECTION_ESTABLISHED",
            "payload": {"status": "connected", "message": "Nexora Live Events connected"}
        })

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)

    async def broadcast(self, message: dict):
        dead = set()
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead.add(connection)
        self.active_connections -= dead

    async def send_to(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)


manager = ConnectionManager()


async def broadcast_system_health():
    """Periodically broadcast system health to all connected clients."""
    while True:
        await asyncio.sleep(15)  # Every 15 seconds
        if manager.active_connections:
            client = get_odoo_client()
            try:
                ai_adapter = AIOperationsAdapter()
                token_usage = ai_adapter.get_token_usage(hours=24)
                running_jobs = ai_adapter.get_running_jobs()

                await manager.broadcast({
                    "type": "SYSTEM_HEALTH",
                    "payload": {
                        "odooConnected": client.is_connected(),
                        "activeConnections": len(manager.active_connections),
                        "runningJobs": len(running_jobs),
                        "tokenUsage": token_usage,
                        "timestamp": asyncio.get_event_loop().time(),
                    }
                })
            except Exception:
                await manager.broadcast({
                    "type": "SYSTEM_HEALTH",
                    "payload": {"odooConnected": False, "timestamp": asyncio.get_event_loop().time()}
                })


async def broadcast_session_updates():
    """Periodically broadcast active session states."""
    while True:
        await asyncio.sleep(10)  # Every 10 seconds
        if manager.active_connections:
            try:
                session_adapter = SessionAdapter()
                sessions_data = session_adapter.get_all_sessions()
                await manager.broadcast({
                    "type": "SESSIONS_UPDATE",
                    "payload": sessions_data
                })
            except Exception:
                pass


@router.websocket("/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)

    # Start background tasks if not already running
    asyncio.create_task(broadcast_system_health())
    asyncio.create_task(broadcast_session_updates())

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type", "")

                if msg_type == "ping":
                    await websocket.send_json({"type": "pong", "timestamp": asyncio.get_event_loop().time()})

                elif msg_type == "SUBSCRIBE_SESSIONS":
                    try:
                        session_adapter = SessionAdapter()
                        sessions = session_adapter.get_all_sessions()
                        await websocket.send_json({"type": "SESSIONS_UPDATE", "payload": sessions})
                    except Exception as e:
                        await websocket.send_json({"type": "ERROR", "payload": {"message": str(e)}})

                elif msg_type == "SUBSCRIBE_AI_OPS":
                    try:
                        ai_adapter = AIOperationsAdapter()
                        running = ai_adapter.get_running_jobs()
                        tokens = ai_adapter.get_token_usage()
                        await websocket.send_json({
                            "type": "AI_OPS_UPDATE",
                            "payload": {"runningJobs": running, "tokenUsage": tokens}
                        })
                    except Exception as e:
                        await websocket.send_json({"type": "ERROR", "payload": {"message": str(e)}})

                elif msg_type == "REQUEST_HEALTH":
                    client = get_odoo_client()
                    await websocket.send_json({
                        "type": "SYSTEM_HEALTH",
                        "payload": {
                            "odooConnected": client.is_connected(),
                            "activeConnections": len(manager.active_connections),
                        }
                    })

            except json.JSONDecodeError:
                pass
            except Exception:
                pass

    except WebSocketDisconnect:
        manager.disconnect(websocket)


def get_manager() -> ConnectionManager:
    return manager
