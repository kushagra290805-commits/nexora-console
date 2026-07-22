import time
import urllib.request
import json
from config.settings import settings

def test_ipv6_timeout():
    # Test with localhost
    t0 = time.perf_counter()
    url_localhost = settings.ODOO_URL.replace("127.0.0.1", "localhost") + "/web/webclient/version_info"
    try:
        req = urllib.request.Request(url_localhost, data=json.dumps({"jsonrpc":"2.0","method":"call","params":{}}).encode())
        req.add_header("Content-Type", "application/json")
        urllib.request.urlopen(req).read()
    except Exception as e:
        pass
    t1 = time.perf_counter()
    print(f"localhost latency: {t1 - t0:.4f}s")
    
    # Test with 127.0.0.1
    t2 = time.perf_counter()
    url_ipv4 = url_localhost.replace("localhost", "127.0.0.1")
    try:
        req = urllib.request.Request(url_ipv4, data=json.dumps({"jsonrpc":"2.0","method":"call","params":{}}).encode())
        req.add_header("Content-Type", "application/json")
        urllib.request.urlopen(req).read()
    except Exception as e:
        pass
    t3 = time.perf_counter()
    print(f"127.0.0.1 latency: {t3 - t2:.4f}s")

if __name__ == "__main__":
    test_ipv6_timeout()
