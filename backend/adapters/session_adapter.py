from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client


class SessionAdapter:
    MODEL = 'nexora.builder_session'
    FIELDS = [
        'id', 'name', 'session_uuid', 'status',
        'project_name', 'runtime_state', 'runtime_health', 'lifecycle_phase',
        'started_at', 'closed_at', 'last_activity', 'create_date', 'write_date',
    ]
    DETAIL_FIELDS = FIELDS + ['notes']

    def _to_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        status = record.get('status', 'draft')
        # Map Odoo status to frontend status
        status_map = {
            'draft': 'idle',
            'active': 'active',
            'running': 'active',
            'stopped': 'idle',
            'closed': 'terminated',
            'terminated': 'terminated',
            'archived': 'archived',
        }
        mapped_status = status_map.get(status, status)

        runtime_health = record.get('runtime_health', 'unknown')
        health_map = {
            'healthy': 'healthy',
            'degraded': 'degraded',
            'error': 'error',
            'unknown': 'unknown',
        }

        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'sessionUuid': record.get('session_uuid', ''),
            'projectId': record.get('project_name', ''),
            'status': mapped_status,
            'environment': record.get('lifecycle_phase', 'development'),
            'runtimeState': record.get('runtime_state', 'stopped'),
            'runtimeHealth': health_map.get(runtime_health, runtime_health),
            'lifecyclePhase': record.get('lifecycle_phase', ''),
            'startedAt': str(record.get('started_at') or record.get('create_date', '')),
            'closedAt': str(record.get('closed_at', '')),
            'lastActivity': str(record.get('last_activity') or record.get('write_date', '')),
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
            'notes': record.get('notes', ''),
        }

    def get_all_sessions(self, search: str = None, status: str = None) -> Dict[str, Any]:
        client = get_odoo_client()
        domain = []
        if search:
            domain.append(['name', 'ilike', search])
        if status:
            # Reverse map frontend status to Odoo status
            odoo_status_map = {
                'active': ['active', 'running'],
                'idle': ['draft', 'stopped'],
                'terminated': ['closed', 'terminated'],
            }
            odoo_statuses = odoo_status_map.get(status, [status])
            if len(odoo_statuses) == 1:
                domain.append(['status', '=', odoo_statuses[0]])
            else:
                domain.append(['status', 'in', odoo_statuses])

        records = client.search_read(self.MODEL, domain, self.FIELDS, order='create_date desc')
        total = client.count(self.MODEL, domain)
        return {'data': [self._to_dto(r) for r in records], 'total': total}

    def get_session(self, session_id: int) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        records = client.read(self.MODEL, [session_id], self.DETAIL_FIELDS)
        if records:
            return self._to_dto(records[0])
        return None

    def create_session(self, data: Dict[str, Any]) -> Dict[str, Any]:
        client = get_odoo_client()
        vals = {
            'name': data.get('name', 'New Session'),
            'project_name': data.get('projectId', ''),
        }
        new_id = client.create(self.MODEL, vals)
        return self.get_session(new_id)

    def action_start(self, session_id: int):
        client = get_odoo_client()
        try:
            client.call(self.MODEL, 'action_start_runtime', [[session_id]])
        except Exception:
            # Fallback: update status directly
            client.write(self.MODEL, [session_id], {'status': 'active'})

    def action_stop(self, session_id: int):
        client = get_odoo_client()
        try:
            client.call(self.MODEL, 'action_stop_runtime', [[session_id]])
        except Exception:
            client.write(self.MODEL, [session_id], {'status': 'stopped'})

    def action_terminate(self, session_id: int):
        client = get_odoo_client()
        try:
            client.call(self.MODEL, 'action_terminate', [[session_id]])
        except Exception:
            client.write(self.MODEL, [session_id], {'status': 'closed'})

    def action_restart(self, session_id: int):
        client = get_odoo_client()
        try:
            client.call(self.MODEL, 'action_restart_runtime', [[session_id]])
        except Exception:
            client.write(self.MODEL, [session_id], {'status': 'active'})

    def delete_session(self, session_id: int) -> bool:
        client = get_odoo_client()
        return client.unlink(self.MODEL, [session_id])
