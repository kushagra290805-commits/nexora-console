from typing import Dict, Any, List
from .odoo_client import get_odoo_client
from datetime import datetime, timedelta
import json


class AIOperationsAdapter:
    """Adapter for AI operations — reading generation jobs, AI metrics from Odoo."""

    JOB_MODEL = 'nexora.generation_job'
    JOB_FIELDS = [
        'id', 'name', 'status', 
        'create_date', 'write_date',
        'error_message', 'metadata_json'
    ]
    
    QUEUE_STATES = ['queued', 'pending']
    RUNNING_STATES = ['running']
    FAILED_STATES = ['failed', 'error']
    TERMINAL_STATES = ['done', 'completed', 'cancelled'] + FAILED_STATES

    def _to_job_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        status = record.get('status', 'pending')
        state_map = {
            'pending': 'Queued',
            'queued': 'Queued',
            'running': 'Running',
            'done': 'Completed',
            'completed': 'Completed',
            'failed': 'Failed',
            'error': 'Failed',
            'cancelled': 'Cancelled',
        }
        
        # Defaults for jobs that predate the metadata propagation fix.
        # "Unknown (Legacy Job)" is intentionally neutral — it signals that
        # the provider/model was not captured at creation time, and MUST NOT
        # imply a specific model was actually used.
        provider = 'unknown'
        model = 'Unknown (Legacy Job)'
        metadata_str = record.get('metadata_json')
        if metadata_str:
            try:
                metadata = json.loads(metadata_str)
                provider = metadata.get('ai_provider', provider)
                model = metadata.get('ai_model', model)
            except Exception:
                pass


        return {
            'id': str(record['id']),
            'name': record.get('name', f"Job #{record['id']}"),
            'status': status,
            'state': state_map.get(status, status.capitalize()),
            'provider': provider,
            'model': model,
            'promptTokens': None,
            'completionTokens': None,
            'totalTokens': None,
            'costUsd': None,
            'durationMs': None,
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
            'errorMessage': record.get('error_message', ''),
            'retryCount': 0,
        }

    def get_running_jobs(self) -> List[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            records = client.search_read(
                self.JOB_MODEL,
                [['status', 'in', self.RUNNING_STATES]],
                self.JOB_FIELDS,
                order='create_date desc'
            )
            return [self._to_job_dto(r) for r in records]
        except Exception:
            return []

    def get_failed_jobs(self, limit: int = 20) -> List[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            records = client.search_read(
                self.JOB_MODEL,
                [['status', 'in', self.FAILED_STATES]],
                self.JOB_FIELDS,
                limit=limit,
                order='write_date desc'
            )
            return [self._to_job_dto(r) for r in records]
        except Exception:
            return []

    def get_queue(self) -> List[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            records = client.search_read(
                self.JOB_MODEL,
                [['status', 'in', self.QUEUE_STATES]],
                self.JOB_FIELDS,
                order='create_date asc'
            )
            return [self._to_job_dto(r) for r in records]
        except Exception:
            return []

    def get_token_usage(self, hours: int = 24) -> Dict[str, Any]:
        # Tokens are not tracked in the current schema
        return None

    def retry_job(self, job_id: int) -> bool:
        client = get_odoo_client()
        if not client.is_connected():
            return False
        try:
            client.call(self.JOB_MODEL, 'action_retry', [[job_id]])
            return True
        except Exception:
            try:
                client.write(self.JOB_MODEL, [job_id], {'status': 'queued', 'error_message': ''})
                return True
            except Exception:
                return False

    def get_model_stats(self) -> List[Dict[str, Any]]:
        # Model stats are not tracked in the current schema
        return None
