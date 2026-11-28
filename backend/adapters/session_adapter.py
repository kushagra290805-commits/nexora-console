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
        'project_name', 'project_id', 'runtime_state', 'runtime_health', 'lifecycle_phase',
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
            'projectRecordId': str(record.get('project_id')[0]) if isinstance(record.get('project_id'), (list, tuple)) and record.get('project_id') else None,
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

    def get_all_sessions(self, search: str = None, status: str = None, current_user: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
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

        if current_user:
            role = current_user.get('role', 'none')
            uid = current_user.get('uid')
            if role in ('super_admin', 'admin'):
                pass
            elif role == 'developer':
                assigned_session_ids = []
                try:
                    assigned_sessions = client.search_read(
                        'nexora.developer_assignment',
                        [['developer_id', '=', uid]],
                        ['builder_session_id']
                    )
                    assigned_session_ids = [
                        r['builder_session_id'][0]
                        for r in assigned_sessions
                        if r.get('builder_session_id') and isinstance(r['builder_session_id'], (list, tuple))
                    ]
                except Exception:
                    pass
                sub_domain = ['|', '|', ['developer_id', '=', uid], ['create_uid', '=', uid], ['id', 'in', assigned_session_ids]]
                domain.extend(sub_domain)
            else:
                domain.append(['id', '=', 0])

        records = client.search_read(self.MODEL, domain, self.FIELDS, order='create_date desc')
        total = client.count(self.MODEL, domain)
        return {'data': [self._to_dto(r) for r in records], 'total': total}

    def get_session(self, session_id: int) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        records = client.read(self.MODEL, [session_id], self.DETAIL_FIELDS)
        if records:
            from utils.runtime_events import session_review_projection
            dto = self._to_dto(records[0])
            dto.update(session_review_projection(client, session_id))
            return dto
        return None

    def create_session(self, data: Dict[str, Any], current_user: Optional[Dict[str, Any]] = None, validated_project_id: Optional[int] = None) -> Dict[str, Any]:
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
        if validated_project_id is not None:
            if type(validated_project_id) is not int or validated_project_id <= 0:
                raise HTTPException(status_code=422, detail="Validated project id must be a positive integer")
            vals['project_id'] = validated_project_id
        if current_user and current_user.get('uid'):
            vals['developer_id'] = current_user.get('uid')
        new_id = client.create(self.MODEL, vals)
        return self.get_session(new_id)

    def action_start(self, session_id: int) -> None:
        """Start the session runtime via the Builder Session Service.

        Calls action_start_runtime on the session model, which delegates to
        nexora.builder_session_service.start_session().
        """
        client = get_odoo_client()
        client.call(self.MODEL, 'action_start_runtime', [[session_id]])

    def action_stop(self, session_id: int) -> Dict[str, Any]:
        """Stop the session runtime via the Builder Session Service."""
        client = get_odoo_client()
        result = client.call(self.MODEL, 'action_stop_runtime', [[session_id]], kwargs={'report_stop': True})
        return self.normalize_stop_report(session_id, result)

    @staticmethod
    def normalize_stop_report(session_id: int, result: Any) -> Dict[str, Any]:
        """Validate this call's identity and allowlisted outcome without retry."""
        if (isinstance(result, dict) and type(result.get('session_id')) is int
                and result['session_id'] == session_id and result.get('action') == 'pause'
                and result.get('runtime_state') == 'unverified'
                and ((result.get('status') == 'failed' and result.get('reason') == 'stop_path_error')
                     or (result.get('status') == 'unverified' and result.get('reason') == 'stop_unverified'))):
            return {key: result[key] for key in ('session_id', 'action', 'status', 'reason', 'runtime_state')}
        return {'session_id': session_id, 'action': 'pause', 'status': 'unverified',
                'reason': 'stop_unverified', 'runtime_state': 'unverified'}

    def action_terminate(self, session_id: int) -> Dict[str, Any]:
        """Destroy the session (stop runtimes, cancel lifecycle) via Builder Session Service."""
        client = get_odoo_client()
        result = client.call(self.MODEL, 'action_destroy_session', [[session_id]],
                             kwargs={'report_cleanup': True})
        return self.normalize_destroy_report(session_id, result)

    @staticmethod
    def normalize_destroy_report(session_id: int, result: Any) -> Dict[str, Any]:
        """Accept only the existing request's sanitized cleanup result; never retry."""
        reasons = {'completed': 'cleanup_completed', 'not_required': 'no_workspace',
                   'failed': 'cleanup_failed'}
        if (isinstance(result, dict) and type(result.get('session_id')) is int
                and result['session_id'] == session_id
                and type(result.get('cancelled')) is bool
                and isinstance(result.get('cleanup'), str)
                and result['cleanup'] in reasons
                and result.get('reason') == reasons[result['cleanup']]):
            return {key: result[key] for key in ('session_id', 'cancelled', 'cleanup', 'reason')}
        return {'session_id': session_id, 'cancelled': None,
                'cleanup': 'unverified', 'reason': 'outcome_unverified'}

    def action_restart(self, session_id: int) -> None:
        """Restart the session runtime via the Builder Session Service."""
        client = get_odoo_client()
        client.call(self.MODEL, 'action_restart_runtime', [[session_id]])



    def delete_session(self, session_id: int) -> bool:
        client = get_odoo_client()
        return client.unlink(self.MODEL, [session_id])

    def verify_session_access(self, session_id: int, user_id: int, role: Optional[str] = None) -> bool:
        """Authorize that the current JWT user has access to this session."""
        if role in ('super_admin', 'admin'):
            return True
        client = get_odoo_client()
        count = client.count(self.MODEL, [
            ['id', '=', session_id],
            '|',
            ['developer_id', '=', user_id],
            ['create_uid', '=', user_id]
        ])
        if count > 0:
            return True
        try:
            assign_count = client.count('nexora.developer_assignment', [
                ['developer_id', '=', user_id],
                ['builder_session_id', '=', session_id]
            ])
            if assign_count > 0:
                return True
        except Exception:
            pass
        return False

    # ─── Canonical Composition Proxy Methods (Phase 52A) ─────────────────────

    def get_composition(self, session_id: int) -> Dict[str, Any]:
        """Proxy to the canonical Odoo composition endpoint."""
        session = self.get_session(session_id)
        if not session or not session.get('sessionUuid'):
            raise HTTPException(status_code=404, detail="Session not found or missing UUID")
        
        client = get_odoo_client()
        url = f"{client.url}/api/v1/sessions/{session['sessionUuid']}/composition"
        
        import urllib.request
        import urllib.error
        import json
        
        req = urllib.request.Request(url, headers={
            "Cookie": f"session_id={client.session_id}"
        })
        
        try:
            with urllib.request.urlopen(req, timeout=client.timeout) as response:
                res_data = json.loads(response.read().decode())
                if 'error' in res_data:
                    raise HTTPException(status_code=400, detail=res_data['error'])
                return res_data.get('data', res_data)
        except urllib.error.HTTPError as e:
            body = e.read().decode()
            raise HTTPException(status_code=e.code, detail=f"{str(e)} - {body}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    # Business-level rejection messages emitted by the Odoo composition controller.
    _RPC_ERROR_STATUS = {
        'Forbidden': 403,
        'Session not found': 404,
        'Undo unavailable': 409,
        'Redo unavailable': 409,
    }
    _MAX_DETAIL_LEN = 300

    @staticmethod
    def unwrap_composition_rpc(res_data: Any) -> Dict[str, Any]:
        """Normalise an Odoo ``type='json'`` response into a result dict or an HTTPException.

        Odoo wraps controller return values in a JSON-RPC envelope
        (``{"jsonrpc": ..., "result": {...}}``). Business rejections are returned by
        the controller as ``{'error': msg}`` and therefore arrive as ``result.error``,
        NOT as a top-level ``error``. Top-level ``error`` is a JSON-RPC level failure
        whose ``data.debug`` carries a traceback and must never reach the client.
        """
        import logging
        log = logging.getLogger(__name__)

        if not isinstance(res_data, dict):
            raise HTTPException(status_code=502, detail="Unexpected response from composition service")

        if res_data.get('error') is not None and 'result' not in res_data:
            # JSON-RPC level error: log full detail server-side only.
            log.error("Composition RPC error: %s", res_data.get('error'))
            raise HTTPException(status_code=502, detail="The composition service could not process this request")

        result = res_data.get('result', res_data)
        if not isinstance(result, dict):
            return {'status': 'success'}

        err = result.get('error')
        if err:
            msg = str(err)
            status = SessionAdapter._RPC_ERROR_STATUS.get(msg)
            if status:
                raise HTTPException(status_code=status, detail=msg)
            # Validation rejection (e.g. invalid token). Only pass through short single-line
            # messages; anything that looks like a traceback is logged and replaced.
            if '\n' in msg or len(msg) > SessionAdapter._MAX_DETAIL_LEN or 'Traceback' in msg:
                log.error("Composition mutation rejected with non-presentable detail: %s", msg)
                raise HTTPException(status_code=422, detail="The change was rejected by the builder")
            raise HTTPException(status_code=422, detail=msg)
        return result

    def _post_composition_action(self, session_id: int, action: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """POST to a canonical Odoo composition action (mutate/undo/redo).

        Single proxy implementation shared by all three actions; Odoo remains the
        only owner of mutation, history and persistence logic.
        """
        session = self.get_session(session_id)
        if not session or not session.get('sessionUuid'):
            raise HTTPException(status_code=404, detail="Session not found or missing UUID")

        client = get_odoo_client()
        url = f"{client.url}/api/v1/sessions/{session['sessionUuid']}/composition/{action}"

        import urllib.request
        import urllib.error
        import json
        import logging

        req = urllib.request.Request(url, data=json.dumps({"params": params}).encode('utf-8'), headers={
            "Content-Type": "application/json",
            "Cookie": f"session_id={client.session_id}"
        })

        try:
            with urllib.request.urlopen(req, timeout=client.timeout) as response:
                res_data = json.loads(response.read().decode())
        except urllib.error.HTTPError as e:
            logging.getLogger(__name__).error("Composition %s HTTP %s: %s", action, e.code, e)
            raise HTTPException(status_code=e.code, detail="The composition service rejected the request")
        except Exception as e:
            logging.getLogger(__name__).error("Composition %s failed: %s", action, e)
            raise HTTPException(status_code=502, detail="The composition service is unavailable")

        # Outside the try block so HTTPException is never re-wrapped.
        return self.unwrap_composition_rpc(res_data)

    def mutate_composition(self, session_id: int, instance_id: str, property_name: str, property_value: Any) -> Dict[str, Any]:
        """Proxy to the canonical Odoo mutation endpoint."""
        return self._post_composition_action(session_id, 'mutate', {
            "instance_id": instance_id,
            "property": property_name,
            "value": property_value,
        })

    def undo_composition(self, session_id: int) -> Dict[str, Any]:
        """Proxy to the canonical Odoo undo endpoint."""
        return self._post_composition_action(session_id, 'undo', {})

    def redo_composition(self, session_id: int) -> Dict[str, Any]:
        """Proxy to the canonical Odoo redo endpoint."""
        return self._post_composition_action(session_id, 'redo', {})
