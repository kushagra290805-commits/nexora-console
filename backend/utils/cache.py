import time
from typing import Any

class TTLCache:
    def __init__(self, ttl_seconds: int = 30):
        self.ttl = ttl_seconds
        self.cache = {}
        self.hits = 0
        self.misses = 0

    def get(self, key: str) -> Any:
        if key in self.cache:
            entry = self.cache[key]
            if time.time() - entry['time'] < self.ttl:
                self.hits += 1
                return entry['value']
            else:
                del self.cache[key]
        self.misses += 1
        return None

    def set(self, key: str, value: Any) -> None:
        self.cache[key] = {
            'value': value,
            'time': time.time()
        }

    def clear(self) -> None:
        self.cache.clear()

    def get_stats(self) -> dict:
        return {
            'hits': self.hits,
            'misses': self.misses,
            'size': len(self.cache)
        }

# Global cache instance for dashboard stats
dashboard_cache = TTLCache(ttl_seconds=15)
