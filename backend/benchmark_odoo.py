import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import time
import threading
import concurrent.futures
from adapters.odoo_client import get_odoo_client

def test_request():
    client = get_odoo_client()
    return client.search_read('res.users', [], ['name'], limit=1)

def run_benchmark(concurrency: int, total_requests: int):
    start = time.perf_counter()
    latencies = []
    
    def worker():
        w_start = time.perf_counter()
        test_request()
        latencies.append((time.perf_counter() - w_start) * 1000)

    with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as executor:
        futures = [executor.submit(worker) for _ in range(total_requests)]
        concurrent.futures.wait(futures)

    total_time = time.perf_counter() - start
    latencies.sort()
    p95 = latencies[int(len(latencies) * 0.95)] if latencies else 0
    avg = sum(latencies) / len(latencies) if latencies else 0
    
    print(f"Concurrency: {concurrency} | Total Req: {total_requests}")
    print(f"Throughput: {total_requests / total_time:.2f} req/sec")
    print(f"Avg Latency: {avg:.2f}ms | p95 Latency: {p95:.2f}ms")
    print("-" * 40)

if __name__ == "__main__":
    print("--- OdooClient Concurrency Benchmark ---")
    run_benchmark(1, 10)
    run_benchmark(5, 50)
    run_benchmark(10, 100)
