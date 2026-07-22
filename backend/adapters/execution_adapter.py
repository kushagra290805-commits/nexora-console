from typing import Dict, Any, Optional
from .odoo_client import get_odoo_client

class ExecutionAdapter:
    """FastAPI adapter for the Execution Engine Service."""

    def start_execution(self, session_id: str) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            result = client.call('nexora.execution_engine_service', 'start_execution', [session_id])
            return result
        except Exception as e:
            return {"status": "error", "error": str(e)}
