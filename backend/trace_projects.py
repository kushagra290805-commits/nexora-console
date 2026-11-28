import os
import time
import requests

def trace_projects():
    # Login
    print("Logging in...")
    login_res = requests.post("http://localhost:8001/api/v1/auth/login", json={
        "username": os.getenv("TEST_USERNAME", ""),
        "password": os.getenv("TEST_PASSWORD", "")
    })
    token = login_res.json().get("access_token")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Warm up OdooClient
    print("Warming up /dashboard...")
    requests.get("http://localhost:8001/api/v1/dashboard", headers=headers)
    
    print("Calling /projects...")
    t0 = time.perf_counter()
    res = requests.get("http://localhost:8001/api/v1/projects", headers=headers)
    t1 = time.perf_counter()
    print(f"/projects took {t1-t0:.2f}s, status {res.status_code}")
    print(res.text[:200])

if __name__ == "__main__":
    trace_projects()
