from typing import Dict, Any, Optional
from .odoo_client import get_odoo_client

class PlannerAdapter:
    """FastAPI adapter for the Project Planner Service."""

    def start_planning(self, session_id: str, requirements: Dict[str, Any]) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            result = client.call('nexora.project_planner_service', 'start_planning', [session_id, requirements])
            return result
        except Exception as e:
            return {"status": "error", "error": str(e)}

    def get_plan_status(self, session_id: str) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            result = client.call('nexora.project_planner_service', 'get_plan_status', [session_id])
            return result
        except Exception as e:
            return {"status": "error", "error": str(e)}
