from typing import Dict, Any, Optional
from .odoo_client import get_odoo_client

class AssistantAdapter:
    """FastAPI adapter for the Builder Assistant Service."""

    def execute(self, session_id: str, intent: str, prompt: str, context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            result = client.call('nexora.builder_assistant_service', 'execute', [session_id, intent, prompt, context or {}])
            return result
        except Exception as e:
            return {"status": "error", "error": str(e)}

    def approve_patch(self, session_id: str, file_path: str, content: str) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            result = client.call('nexora.builder_assistant_service', 'approve_patch', [session_id, file_path, content])
            return result
        except Exception as e:
            return {"status": "error", "error": str(e)}
