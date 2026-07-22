from typing import List, Dict, Any, Optional
from fastapi import HTTPException
from .odoo_client import get_odoo_client


# Canonical nexora.builder_session lifecycle statuses as defined in Odoo model.
# Never add statuses that do not exist in the model's Selection field.
ODOO_SESSION_STATUSES = [
    'draft', 'preparing', 'generating', 'ai_reviewing', 'developer_review',
    'running', 'testing', 'qa', 'client_review', 'approved',
    'deploying', 'completed', 'failed', 'cancelled',
]

# Canonical nexora.builder_session runtime_state values.
ODOO_RUNTIME_STATES = ['stopped', 'starting', 'running', 'busy', 'stopping', 'error']

# UI tab → Odoo lifecycle statuses mapping.
# These mappings are read-only UI groupings — they do NOT write any values to Odoo.
_UI_TAB_TO_ODOO_STATUSES: Dict[str, List[str]] = {
    'active':     ['preparing', 'generating', 'ai_reviewing', 'developer_review',
                   'running', 'testing', 'qa', 'client_review', 'deploying'],
    'idle':       ['draft', 'approved'],
    'terminated': ['completed', 'failed', 'cancelled'],
}


class SessionAdapter:
    MODEL = 'nexora.builder_session'
    FIELDS = [
        'id', 'name', 'session_uuid', 'status',
        'project_name', 'runtime_state', 'runtime_health', 'lifecycle_phase',
        'started_at', 'closed_at', 'last_activity', 'create_date', 'write_date',
        'builder_configuration_id',
    ]
    DETAIL_FIELDS = FIELDS + ['notes']

    def _to_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        """Convert an Odoo record to the canonical session DTO.

        Lifecycle (status) and Runtime (runtime_state) are treated as independent
        concepts and are both returned without inference or cross-mapping.
        """
        config = record.get('builder_configuration_id')
        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'sessionUuid': record.get('session_uuid', ''),
            'projectId': record.get('project_name', ''),
            # Canonical Odoo lifecycle status — no mapping applied.
            'status': record.get('status', 'draft'),
            # Canonical Odoo runtime state — independent of lifecycle status.
            'runtimeState': record.get('runtime_state', 'stopped'),
            'runtimeHealth': record.get('runtime_health', 'unknown'),
            # Computed display field from Odoo.
            'lifecyclePhase': record.get('lifecycle_phase') or '',
            'builderConfigurationId': str(config[0]) if isinstance(config, (list, tuple)) else None,
            'builderConfigurationName': config[1] if isinstance(config, (list, tuple)) and len(config) > 1 else None,
            'startedAt': str(record.get('started_at') or record.get('create_date', '')),
            'closedAt': str(record.get('closed_at') or ''),
            'lastActivity': str(record.get('last_activity') or record.get('write_date', '')),
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
            'notes': record.get('notes') or '',
        }

    def get_all_sessions(self, search: str = None, status: str = None) -> Dict[str, Any]:
        client = get_odoo_client()
        domain = []
        if search:
            domain.append(['name', 'ilike', search])
        if status:
            # Map UI tab keys to canonical Odoo status lists (read-only grouping).
            odoo_statuses = _UI_TAB_TO_ODOO_STATUSES.get(status)
            if odoo_statuses:
                domain.append(['status', 'in', odoo_statuses])
            elif status in ODOO_SESSION_STATUSES:
                # Allow direct Odoo status filtering too.
                domain.append(['status', '=', status])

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
        """Create a new Builder Session.

        Requires `builderConfigurationId` — the caller must select an existing
        nexora.builder_configuration record.  Returns HTTP 422 if the field is
        missing rather than attempting auto-creation of a configuration (which
        would produce orphan records with no business meaning).
        """
        builder_config_id = data.get('builderConfigurationId')
        if not builder_config_id:
            raise HTTPException(
                status_code=422,
                detail=(
                    "builderConfigurationId is required to create a Builder Session. "
                    "Fetch available configurations from GET /api/v1/builder-configurations "
                    "and include the selected id in this request."
                ),
            )

        try:
            builder_config_id = int(builder_config_id)
        except (TypeError, ValueError):
            raise HTTPException(
                status_code=422,
                detail="builderConfigurationId must be a valid integer id.",
            )

        client = get_odoo_client()
        # Validate the configuration actually exists before write.
        configs = client.read('nexora.builder_configuration', [builder_config_id], ['id', 'name'])
        if not configs:
            raise HTTPException(
                status_code=422,
                detail=f"Builder Configuration with id={builder_config_id} does not exist.",
            )

        vals = {
            'name': data.get('name', 'New Session'),
            'project_name': data.get('projectId', ''),
            'builder_configuration_id': builder_config_id,
        }
        new_id = client.create(self.MODEL, vals)
        return self.get_session(new_id)

    def action_start(self, session_id: int) -> None:
        """Start the session runtime via the Builder Session Service.

        Calls action_start_runtime on the session model, which delegates to
        nexora.builder_session_service.start_session().
        """
        client = get_odoo_client()
        client.call(self.MODEL, 'action_start_runtime', [[session_id]])

    def action_stop(self, session_id: int) -> None:
        """Stop the session runtime via the Builder Session Service."""
        client = get_odoo_client()
        client.call(self.MODEL, 'action_stop_runtime', [[session_id]])

    def action_terminate(self, session_id: int) -> None:
        """Destroy the session (stop runtimes, cancel lifecycle) via Builder Session Service."""
        client = get_odoo_client()
        client.call(self.MODEL, 'action_destroy_session', [[session_id]])

    def action_restart(self, session_id: int) -> None:
        """Restart the session runtime via the Builder Session Service."""
        client = get_odoo_client()
        client.call(self.MODEL, 'action_restart_runtime', [[session_id]])



    def delete_session(self, session_id: int) -> bool:
        client = get_odoo_client()
        return client.unlink(self.MODEL, [session_id])
