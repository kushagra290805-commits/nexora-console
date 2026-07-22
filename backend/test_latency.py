import time
import requests
import json
import logging
from concurrent.futures import ThreadPoolExecutor

def test_api():
    print("Testing /api/v1/projects endpoint...")
    
    # 1. Login to get token
    t0 = time.perf_counter()
    login_res = requests.post("http://localhost:8000/api/v1/auth/login", json={
        "username": "admin",
        "password": "admin"
    })
    token = login_res.json().get("access_token")
    print(f"Login took: {time.perf_counter() - t0:.2f}s")
    
    # 2. Get projects
    headers = {"Authorization": f"Bearer {token}"}
    t1 = time.perf_counter()
    res = requests.get("http://localhost:8000/api/v1/projects", headers=headers)
    t2 = time.perf_counter()
    
    duration = t2 - t1
    print(f"/projects endpoint returned status {res.status_code}")
    print(f"Total duration: {duration:.2f}s")
    
if __name__ == "__main__":
    test_api()
