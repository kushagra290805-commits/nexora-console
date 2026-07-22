import time
import json
import urllib.request

import jwt
from config.settings import settings

def profile_projects():
    report = {}
    
    # 1. JWT Validation Time (Simulated)
    t0 = time.perf_counter()
    token = jwt.encode({"sub": "admin", "uid": 2}, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    t1 = time.perf_counter()
    report['jwt_validation'] = t1 - t0
    
    # 2. Odoo JSON-RPC Authentication
    t0 = time.perf_counter()
    url = f"{settings.ODOO_URL}/web/session/authenticate"
    data = json.dumps({
        "jsonrpc": "2.0",
        "method": "call",
        "params": {"db": settings.ODOO_DB, "login": settings.ODOO_USERNAME, "password": settings.ODOO_PASSWORD}
    }).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as response:
        res_data = json.loads(response.read().decode())
        session_id = None
        for header, value in response.getheaders():
            if header.lower() == 'set-cookie':
                for part in value.split(';'):
                    if part.strip().startswith('session_id='):
                        session_id = part.strip().split('=')[1]
    t1 = time.perf_counter()
    report['jsonrpc_auth'] = t1 - t0
    
    # 3. JSON-RPC search_read (nexora.project)
    t0 = time.perf_counter()
    url = f"{settings.ODOO_URL}/web/dataset/call_kw/nexora.project/search_read"
    data = json.dumps({
        "jsonrpc": "2.0",
        "method": "call",
        "params": {
            "model": "nexora.project",
            "method": "search_read",
            "args": [[]],
            "kwargs": {
                "fields": ['id', 'name', 'status', 'partner_id', 'create_date', 'write_date'],
                "order": "create_date desc"
            }
        }
    }).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "Cookie": f"session_id={session_id}"})
    with urllib.request.urlopen(req) as response:
        projects_data = json.loads(response.read().decode())
    t1 = time.perf_counter()
    report['jsonrpc_search_read'] = t1 - t0
    
    # 4. JSON-RPC search_count (nexora.project)
    t0 = time.perf_counter()
    url = f"{settings.ODOO_URL}/web/dataset/call_kw/nexora.project/search_count"
    data = json.dumps({
        "jsonrpc": "2.0",
        "method": "call",
        "params": {
            "model": "nexora.project",
            "method": "search_count",
            "args": [[]],
            "kwargs": {}
        }
    }).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "Cookie": f"session_id={session_id}"})
    with urllib.request.urlopen(req) as response:
        count_data = json.loads(response.read().decode())
    t1 = time.perf_counter()
    report['jsonrpc_search_count'] = t1 - t0
    
    # 5. DTO Serialization
    t0 = time.perf_counter()
    results = projects_data.get('result', [])
    dto_list = []
    for record in results:
        partner = record.get('partner_id')
        dto = {
            'id': str(record.get('id')),
            'name': record.get('name', ''),
            'description': '',
            'status': record.get('status', 'draft'),
            'client': partner[1] if isinstance(partner, (list, tuple)) and len(partner) > 1 else 'N/A',
            'clientId': partner[0] if isinstance(partner, (list, tuple)) else None,
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
        }
        dto_list.append(dto)
    t1 = time.perf_counter()
    report['dto_serialization'] = t1 - t0
    
    # 6. JSON Response Serialization
    t0 = time.perf_counter()
    json.dumps({'data': dto_list, 'total': count_data.get('result', 0)})
    t1 = time.perf_counter()
    report['json_response_serialization'] = t1 - t0
    
    print(json.dumps(report, indent=2))
    


if __name__ == "__main__":
    profile_projects()
