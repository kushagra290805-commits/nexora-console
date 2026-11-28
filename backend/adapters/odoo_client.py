import json
import urllib.request
import urllib.error
import threading
import time
import os
import logging
from typing import Any, List, Dict, Optional
from config.settings import settings

logger = logging.getLogger("api")

class OdooClient:
    def __init__(self):
        self.url = settings.ODOO_URL
        self.db = settings.ODOO_DB
        self.username = settings.ODOO_USERNAME
        self.password = settings.ODOO_PASSWORD
        self.timeout = float(os.getenv("ODOO_XMLRPC_TIMEOUT", "10.0"))
        
        self.session_id = None
        self.latency_ms = 0.0
        self._auth_lock = threading.RLock()

        try:
            start_time = time.perf_counter()
            self._authenticate()
            self.latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
            logger.info(f"OdooClient JSON-RPC connected in {self.latency_ms}ms")
        except Exception as e:
            self.session_id = None
            self._connect_error = str(e)
            logger.error(f"OdooClient connection failed: {self._connect_error}")

    def _authenticate(self):
        with self._auth_lock:
            url = f"{self.url}/web/session/authenticate"
            data = json.dumps({
                "jsonrpc": "2.0",
                "method": "call",
                "params": {
                    "db": self.db,
                    "login": self.username,
                    "password": self.password
                }
            }).encode('utf-8')
            req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=self.timeout) as response:
                res_data = json.loads(response.read().decode())
                if 'error' in res_data:
                    self.session_id = None
                    raise Exception(res_data['error'])
                
                for header, value in response.getheaders():
                    if header.lower() == 'set-cookie':
                        for part in value.split(';'):
                            if part.strip().startswith('session_id='):
                                self.session_id = part.strip().split('=')[1]
                                return
                self.session_id = None
                raise Exception("Authentication failed, no session_id cookie found")

    def is_connected(self) -> bool:
        return self.session_id is not None

    def _execute_with_logging(self, model: str, method: str, args: List[Any], kwargs: Dict[str, Any] = None, timeout: Optional[float] = None) -> Any:
        if kwargs is None:
            kwargs = {}
        if model == 'ir.module.module' and method in ('write', 'create'):
            payload = (args[1] if method == 'write' and len(args) > 1 else
                       args[0] if method == 'create' and args else kwargs.get('vals', kwargs.get('vals_list', {})))
            rows = payload if isinstance(payload, list) else [payload]
            if any(isinstance(row, dict) and 'state' in row for row in rows):
                raise ValueError('Use supported Odoo lifecycle operations for module state changes')
        start_time = time.perf_counter()

        active_session = self.session_id
        if not active_session:
            with self._auth_lock:
                if not self.session_id:
                    self._authenticate()
                active_session = self.session_id

        url = f"{self.url}/web/dataset/call_kw/{model}/{method}"
        data = json.dumps({
            "jsonrpc": "2.0",
            "method": "call",
            "params": {
                "model": model,
                "method": method,
                "args": args,
                "kwargs": kwargs
            }
        }).encode('utf-8')

        req = urllib.request.Request(url, data=data, headers={
            "Content-Type": "application/json",
            "Cookie": f"session_id={active_session}"
        })

        try:
            # Phase 47.31: per-call timeout override â€” long synchronous
            # delegations (full generation) must not die at the default
            # transport timeout while the Odoo-side owner keeps running.
            with urllib.request.urlopen(req, timeout=timeout or self.timeout) as response:
                res_data = json.loads(response.read().decode())

                duration = round((time.perf_counter() - start_time) * 1000, 2)
                logger.info(f"[JSON-RPC] {model}.{method} took {duration}ms")

                if 'error' in res_data:
                    err = res_data['error']
                    err_data = err.get('data', err) if isinstance(err, dict) else err
                    err_msg = str(err_data)
                    if 'SessionExpiredException' in err_msg or 'Session expired' in err_msg:
                        logger.warning(f"[JSON-RPC] Session expired during {model}.{method}, re-authenticating and retrying...")
                        with self._auth_lock:
                            if self.session_id == active_session or not self.session_id:
                                self._authenticate()
                            fresh_session = self.session_id

                        retry_req = urllib.request.Request(url, data=data, headers={
                            "Content-Type": "application/json",
                            "Cookie": f"session_id={fresh_session}"
                        })
                        with urllib.request.urlopen(retry_req, timeout=timeout or self.timeout) as retry_response:
                            retry_data = json.loads(retry_response.read().decode())
                            if 'error' in retry_data:
                                raise Exception(retry_data['error'].get('data', retry_data['error']))
                            return retry_data.get('result')

                    raise Exception(res_data['error'].get('data', res_data['error']))

                return res_data.get('result')
        except Exception as e:
            duration = round((time.perf_counter() - start_time) * 1000, 2)
            logger.error(f"[JSON-RPC Error] {model}.{method} failed after {duration}ms: {type(e).__name__}")
            raise

    def execute_kw(self, model: str, method: str, args: List[Any], kwargs: Dict[str, Any] = None, timeout: Optional[float] = None) -> Any:
        return self._execute_with_logging(model, method, args, kwargs, timeout)

    def search_read(self, model: str, domain: List[Any], fields: List[str] = None, limit: int = 200, offset: int = 0, order: str = None) -> List[Dict[str, Any]]:
        kwargs: Dict[str, Any] = {'limit': limit, 'offset': offset}
        if fields: kwargs['fields'] = fields
        if order: kwargs['order'] = order
        return self.execute_kw(model, 'search_read', [domain], kwargs)

    def search(self, model: str, domain: List[Any], limit: int = 200) -> List[int]:
        return self.execute_kw(model, 'search', [domain], {'limit': limit})

    def read(self, model: str, ids: List[int], fields: List[str] = None) -> List[Dict[str, Any]]:
        kwargs = {}
        if fields: kwargs['fields'] = fields
        return self.execute_kw(model, 'read', [ids], kwargs)

    def write(self, model: str, ids: List[int], vals: Dict[str, Any]) -> bool:
        return self.execute_kw(model, 'write', [ids, vals])

    def create(self, model: str, vals: Dict[str, Any]) -> int:
        return self.execute_kw(model, 'create', [vals])

    def unlink(self, model: str, ids: List[int]) -> bool:
        return self.execute_kw(model, 'unlink', [ids])

    def count(self, model: str, domain: List[Any]) -> int:
        return self.execute_kw(model, 'search_count', [domain])

    def call(self, model: str, method: str, args: List[Any] = None, kwargs: Dict[str, Any] = None, timeout: Optional[float] = None) -> Any:
        return self.execute_kw(model, method, args or [], kwargs or {}, timeout)

_client_instance: Optional[OdooClient] = None
_client_lock = threading.Lock()

def get_odoo_client() -> OdooClient:
    global _client_instance
    if _client_instance is None or not _client_instance.is_connected():
        with _client_lock:
            if _client_instance is None or not _client_instance.is_connected():
                _client_instance = OdooClient()
    return _client_instance
