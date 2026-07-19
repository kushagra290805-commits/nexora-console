from typing import Dict, Any, List
from .odoo_client import get_odoo_client
from datetime import datetime, timedelta


class AIOperationsAdapter:
    """Adapter for AI operations — reading generation jobs, AI metrics from Odoo."""

    JOB_MODEL = 'nexora.generation_job'
    JOB_FIELDS = [
        'id', 'name', 'status', 'provider', 'model_name',
        'prompt_tokens', 'completion_tokens', 'total_tokens',
        'cost_usd', 'duration_ms', 'create_date', 'write_date',
        'error_message', 'retry_count',
    ]

    def _to_job_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        status = record.get('status', 'pending')
        state_map = {
            'pending': 'Queued',
            'running': 'Running',
            'done': 'Completed',
            'completed': 'Completed',
            'failed': 'Failed',
            'error': 'Failed',
            'cancelled': 'Cancelled',
        }
        return {
            'id': str(record['id']),
            'name': record.get('name', f"Job #{record['id']}"),
            'status': record.get('status', 'pending'),
            'state': state_map.get(status, status.capitalize()),
            'provider': record.get('provider', 'openrouter'),
            'model': record.get('model_name', 'unknown'),
            'promptTokens': record.get('prompt_tokens', 0) or 0,
            'completionTokens': record.get('completion_tokens', 0) or 0,
            'totalTokens': record.get('total_tokens', 0) or 0,
            'costUsd': float(record.get('cost_usd', 0) or 0),
            'durationMs': record.get('duration_ms', 0) or 0,
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
            'errorMessage': record.get('error_message', ''),
            'retryCount': record.get('retry_count', 0) or 0,
        }

    def get_running_jobs(self) -> List[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            records = client.search_read(
                self.JOB_MODEL,
                [['status', 'in', ['pending', 'running']]],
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
                [['status', 'in', ['failed', 'error']]],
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
                [['status', '=', 'pending']],
                self.JOB_FIELDS,
                order='create_date asc'
            )
            return [self._to_job_dto(r) for r in records]
        except Exception:
            return []

    def get_token_usage(self, hours: int = 24) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {'totalTokens': 0, 'promptTokens': 0, 'completionTokens': 0, 'estimatedCostUsd': 0.0}
        try:
            since = (datetime.utcnow() - timedelta(hours=hours)).strftime('%Y-%m-%d %H:%M:%S')
            records = client.search_read(
                self.JOB_MODEL,
                [['create_date', '>=', since], ['status', 'in', ['done', 'completed']]],
                ['prompt_tokens', 'completion_tokens', 'total_tokens', 'cost_usd'],
                limit=5000
            )
            prompt_tokens = sum(r.get('prompt_tokens', 0) or 0 for r in records)
            completion_tokens = sum(r.get('completion_tokens', 0) or 0 for r in records)
            total_tokens = sum(r.get('total_tokens', 0) or 0 for r in records)
            cost = sum(float(r.get('cost_usd', 0) or 0) for r in records)
            return {
                'totalTokens': total_tokens,
                'promptTokens': prompt_tokens,
                'completionTokens': completion_tokens,
                'estimatedCostUsd': round(cost, 4),
                'jobCount': len(records),
                'hours': hours,
            }
        except Exception:
            return {'totalTokens': 0, 'promptTokens': 0, 'completionTokens': 0, 'estimatedCostUsd': 0.0}

    def retry_job(self, job_id: int) -> bool:
        client = get_odoo_client()
        if not client.is_connected():
            return False
        try:
            client.call(self.JOB_MODEL, 'action_retry', [[job_id]])
            return True
        except Exception:
            try:
                client.write(self.JOB_MODEL, [job_id], {'status': 'pending', 'retry_count': 0, 'error_message': ''})
                return True
            except Exception:
                return False

    def get_model_stats(self) -> List[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            since = (datetime.utcnow() - timedelta(days=7)).strftime('%Y-%m-%d %H:%M:%S')
            records = client.search_read(
                self.JOB_MODEL,
                [['create_date', '>=', since]],
                ['model_name', 'status', 'total_tokens', 'cost_usd', 'duration_ms'],
                limit=5000
            )
            stats: Dict[str, Any] = {}
            for r in records:
                model = r.get('model_name', 'unknown') or 'unknown'
                if model not in stats:
                    stats[model] = {'model': model, 'total': 0, 'success': 0, 'failed': 0, 'tokens': 0, 'cost': 0.0, 'avgDurationMs': []}
                stats[model]['total'] += 1
                if r.get('status') in ('done', 'completed'):
                    stats[model]['success'] += 1
                elif r.get('status') in ('failed', 'error'):
                    stats[model]['failed'] += 1
                stats[model]['tokens'] += r.get('total_tokens', 0) or 0
                stats[model]['cost'] += float(r.get('cost_usd', 0) or 0)
                if r.get('duration_ms'):
                    stats[model]['avgDurationMs'].append(r['duration_ms'])

            result = []
            for model, s in stats.items():
                durations = s.pop('avgDurationMs')
                s['avgDurationMs'] = int(sum(durations) / len(durations)) if durations else 0
                s['cost'] = round(s['cost'], 4)
                s['successRate'] = round(s['success'] / s['total'] * 100, 1) if s['total'] > 0 else 0
                result.append(s)
            return sorted(result, key=lambda x: x['total'], reverse=True)
        except Exception:
            return []
