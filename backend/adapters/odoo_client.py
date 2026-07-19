import xmlrpc.client
import os
from typing import Any, List, Dict, Optional
from config.settings import settings


class OdooClient:
    def __init__(self):
        self.url = settings.ODOO_URL
        self.db = settings.ODOO_DB
        self.username = settings.ODOO_USERNAME
        self.password = settings.ODOO_PASSWORD

        try:
            self.common = xmlrpc.client.ServerProxy(f'{self.url}/xmlrpc/2/common')
            self.uid = self.common.authenticate(self.db, self.username, self.password, {})
            self.models = xmlrpc.client.ServerProxy(f'{self.url}/xmlrpc/2/object')
            if not self.uid:
                raise Exception("Odoo authentication failed — check credentials")
        except Exception as e:
            self.uid = None
            self.models = None
            self._connect_error = str(e)

    def is_connected(self) -> bool:
        return self.uid is not None

    def execute_kw(self, model: str, method: str, args: List[Any], kwargs: Dict[str, Any] = None) -> Any:
        if kwargs is None:
            kwargs = {}
        return self.models.execute_kw(self.db, self.uid, self.password, model, method, args, kwargs)

    def search_read(self, model: str, domain: List[Any], fields: List[str] = None, limit: int = 200, order: str = None) -> List[Dict[str, Any]]:
        kwargs: Dict[str, Any] = {'limit': limit}
        if fields:
            kwargs['fields'] = fields
        if order:
            kwargs['order'] = order
        return self.execute_kw(model, 'search_read', [domain], kwargs)

    def search(self, model: str, domain: List[Any], limit: int = 200) -> List[int]:
        return self.execute_kw(model, 'search', [domain], {'limit': limit})

    def read(self, model: str, ids: List[int], fields: List[str] = None) -> List[Dict[str, Any]]:
        kwargs = {}
        if fields:
            kwargs['fields'] = fields
        return self.execute_kw(model, 'read', [ids], kwargs)

    def write(self, model: str, ids: List[int], vals: Dict[str, Any]) -> bool:
        return self.execute_kw(model, 'write', [ids, vals])

    def create(self, model: str, vals: Dict[str, Any]) -> int:
        return self.execute_kw(model, 'create', [vals])

    def unlink(self, model: str, ids: List[int]) -> bool:
        return self.execute_kw(model, 'unlink', [ids])

    def count(self, model: str, domain: List[Any]) -> int:
        return self.execute_kw(model, 'search_count', [domain])

    def call(self, model: str, method: str, args: List[Any] = None, kwargs: Dict[str, Any] = None) -> Any:
        return self.execute_kw(model, method, args or [], kwargs or {})


# Singleton client with lazy reconnect
_client_instance: Optional[OdooClient] = None


def get_odoo_client() -> OdooClient:
    global _client_instance
    if _client_instance is None or not _client_instance.is_connected():
        _client_instance = OdooClient()
    return _client_instance
