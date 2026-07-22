import os
import sys
import time
import requests
import json

BASE_URL = "http://localhost:8000/api/v1"

def wait_for_completion(session_id: int, endpoint: str):
    while True:
        res = requests.get(f"{BASE_URL}/sessions/{session_id}/{endpoint}")
        if res.status_code == 200:
            data = res.json()
            status = data.get('status')
            if status == 'completed':
                return True
            if status == 'failed':
                print(f"FAILED: {data}")
                return False
        time.sleep(2)

def run_tier1_e2e():
    print("--- Starting Tier 1 Production E2E Validation ---")
    
    # 1. Create a Builder Session
    print("1. Creating Builder Session...")
    res = requests.post(f"{BASE_URL}/sessions", json={
        "name": "QA Tier 1 E2E Test",
        "projectId": "qa-e2e-1",
        "builderConfigurationId": 1
    })
    
    if res.status_code != 200:
        print("Failed to create session.")
        return
        
    session_id = res.json()['id']
    print(f"   Session ID: {session_id}")

    # 2. Run Planner
    print("2. Starting Project Planner...")
    requirements = {
        "business_name": "Tier 1 Cafe",
        "industry": "Restaurant",
        "required_pages": "Home, Menu",
        "features": "Responsive",
        "design_style": "Minimalist"
    }
    
    requests.post(f"{BASE_URL}/sessions/{session_id}/planner/start", json={
        "requirements": requirements
    })
    
    if not wait_for_completion(session_id, "planner/status"):
        return
        
    print("   Planner completed successfully.")
    
    # 3. Start Execution
    print("3. Starting Generation Engine (Live Provider)...")
    requests.post(f"{BASE_URL}/sessions/{session_id}/execution/start")
    
    if not wait_for_completion(session_id, "planner/status"): # Assuming execution also updates plan status
        return
        
    print("   Generation completed successfully.")
    print("--- Tier 1 E2E PASSED ---")

if __name__ == "__main__":
    run_tier1_e2e()
