# -*- coding: utf-8 -*-
from typing import Dict, Any, List, Optional
from .odoo_client import get_odoo_client
from datetime import datetime, timedelta
import json


class AIOperationsAdapter:
    """Adapter for AI operations — reading generation jobs, AI metrics, and telemetry from Odoo."""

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
        
        # Defaults for jobs that predate metadata propagation.
        requested_provider = 'unknown'
        requested_model = 'Unknown (Legacy Job)'
        executed_provider = None
        executed_model = None
        reported_model = None
        is_confirmed = False
        execution_role = 'executor'
        fallback_occurred = False
        failure_category = None
        retry_count = 0
        prompt_tokens = None
        completion_tokens = None
        total_tokens = None
        cost_usd = None
        usage_source = 'unavailable'

        metadata_str = record.get('metadata_json')
        if metadata_str:
            try:
                metadata = json.loads(metadata_str)
                if isinstance(metadata, dict):
                    requested_provider = metadata.get('requested_provider') or metadata.get('ai_provider') or requested_provider
                    requested_model = metadata.get('requested_model') or metadata.get('ai_model') or requested_model
                    executed_provider = metadata.get('executed_provider')
                    executed_model = metadata.get('executed_model')
                    reported_model = metadata.get('reported_model')
                    is_confirmed = False
                    execution_role = metadata.get('execution_role') or 'executor'
                    fallback_occurred = bool(metadata.get('fallback_occurred', False))
                    failure_category = metadata.get('failure_category')
                    retry_count = int(metadata.get('retry_count', 0) or 0)
                    
                    if metadata.get('prompt_tokens') is not None:
                        prompt_tokens = int(metadata['prompt_tokens'])
                    if metadata.get('completion_tokens') is not None:
                        completion_tokens = int(metadata['completion_tokens'])
                    if metadata.get('total_tokens') is not None:
                        total_tokens = int(metadata['total_tokens'])
                    elif prompt_tokens is not None and completion_tokens is not None:
                        total_tokens = prompt_tokens + completion_tokens
                        
                    if total_tokens is not None:
                        usage_source = 'provider_reported'
                        
                    if metadata.get('cost_usd') is not None:
                        cost_usd = float(metadata['cost_usd'])
            except Exception:
                pass

        err_msg = record.get('error_message', '') or ''
        if not failure_category and status in ('failed', 'error') and err_msg:
            err_low = err_msg.lower()
            if 'truncated_json' in err_low or 'truncated json' in err_low or "expecting ',' delimiter" in err_low or 'unterminated string' in err_low:
                failure_category = 'truncated_json'
            elif 'malformed_json' in err_low or 'invalid json' in err_low or 'jsondecodeerror' in err_low:
                failure_category = 'malformed_json'
            elif 'schema_validation_error' in err_low or 'schema validation failed' in err_low:
                failure_category = 'schema_validation_error'
            elif 'missing blueprint' in err_low or 'blueprint not found' in err_low:
                failure_category = 'missing_prerequisite'
            else:
                failure_category = 'execution_error'

        is_queued = status in ('pending', 'queued')
        if is_queued:
            attribution_mode = 'requested'
            display_provider = requested_provider
            display_model = requested_model
        elif executed_provider and executed_model:
            attribution_mode = 'executed'
            display_provider = executed_provider
            if reported_model and reported_model != executed_model:
                display_model = f"{reported_model} (reported by provider)"
            else:
                display_model = executed_model
        else:
            attribution_mode = 'historical_recorded'
            display_provider = requested_provider
            display_model = requested_model

        created_at = str(record.get('create_date', ''))
        updated_at = str(record.get('write_date', ''))
        is_within_7d = False
        try:
            ts_str = updated_at or created_at
            if ts_str:
                ts_dt = datetime.strptime(ts_str[:19], '%Y-%m-%d %H:%M:%S')
                is_within_7d = ts_dt >= (datetime.utcnow() - timedelta(days=7))
        except Exception:
            pass

        return {
            'id': str(record['id']),
            'name': record.get('name', f"Job #{record['id']}"),
            'status': status,
            'state': state_map.get(status, status.capitalize()),
            'provider': display_provider,
            'model': display_model,
            'requestedProvider': requested_provider,
            'requestedModel': requested_model,
            'executedProvider': executed_provider,
            'executedModel': executed_model,
            'reportedModel': reported_model,
            'isConfirmed': is_confirmed,
            'attributionMode': attribution_mode,
            'executionRole': execution_role,
            'fallbackOccurred': fallback_occurred,
            'failureCategory': failure_category,
            'promptTokens': prompt_tokens,
            'completionTokens': completion_tokens,
            'totalTokens': total_tokens,
            'costUsd': cost_usd,
            'usageSource': usage_source,
            'durationMs': None,
            'createdAt': created_at,
            'updatedAt': updated_at,
            'errorMessage': err_msg,
            'retryCount': retry_count,
            'isWithin7d': is_within_7d,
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

    HISTORY_MODEL = 'nexora.ai_execution_history'
    HISTORY_FIELDS_EXTENDED = [
        'id', 'execution_id', 'provider', 'model', 'requested_model', 'resolved_model',
        'reported_model', 'usage_source', 'status', 'cost', 'token_usage', 'prompt_tokens',
        'completion_tokens', 'latency', 'retry_count', 'create_date', 'error_message',
        'failure_classification', 'resolution_trace', 'builder_session_id', 'project_id',
        'workspace_id', 'job_id'
    ]
    HISTORY_FIELDS_BASIC = [
        'id', 'execution_id', 'provider', 'model', 'status', 
        'cost', 'token_usage', 'prompt_tokens', 'completion_tokens', 
        'latency', 'retry_count', 'create_date', 'error_message',
        'failure_classification', 'resolution_trace', 'builder_session_id',
        'project_id', 'workspace_id', 'job_id'
    ]

    def _safe_search_history(self, client, domain: list, limit: int = 1000, offset: int = 0, order: str = 'create_date desc') -> List[Dict[str, Any]]:
        """Search execution history records, gracefully falling back to basic fields if schema is unmigrated."""
        try:
            return client.search_read(
                self.HISTORY_MODEL,
                domain,
                self.HISTORY_FIELDS_EXTENDED,
                limit=limit,
                offset=offset,
                order=order
            )
        except Exception:
            try:
                return client.search_read(
                    self.HISTORY_MODEL,
                    domain,
                    self.HISTORY_FIELDS_BASIC,
                    limit=limit,
                    offset=offset,
                    order=order
                )
            except Exception:
                return []

    def _load_catalog_pricing(self, client) -> Dict[tuple, Dict[str, Any]]:
        """Load model pricing (USD per 1k tokens) from nexora.ai_model_catalog."""
        pricing_map: Dict[tuple, Dict[str, Any]] = {}
        try:
            rows = client.search_read(
                'nexora.ai_model_catalog',
                [],
                ['provider', 'model_id', 'price_prompt', 'price_completion', 'is_free'],
                limit=2000
            )
            for row in rows:
                prov = (row.get('provider') or '').strip()
                mid = (row.get('model_id') or '').strip()
                if prov and mid:
                    pricing_map[(prov, mid)] = {
                        'price_prompt': float(row.get('price_prompt') or 0.0),
                        'price_completion': float(row.get('price_completion') or 0.0),
                        'is_free': bool(row.get('is_free', False)),
                    }
        except Exception:
            pass
        return pricing_map

    def _compute_record_economics(self, r: Dict[str, Any], catalog_pricing: Dict[tuple, Dict[str, Any]]) -> Dict[str, Any]:
        """
        Compute truthful token and cost accounting and authoritative model attribution.
        Never fabricates prompt/completion splits or missing token counts.
        """
        trace = {}
        if r.get('resolution_trace'):
            try:
                trace = json.loads(r['resolution_trace']) if isinstance(r['resolution_trace'], str) else {}
            except Exception:
                trace = {}
        if not isinstance(trace, dict):
            trace = {}

        provider = (r.get('provider') or '').strip()
        model = (r.get('model') or '').strip()
        
        # Authoritative model identities
        requested_model = r.get('requested_model') or trace.get('requested_model') or trace.get('selected_model') or model
        resolved_model = r.get('resolved_model') or trace.get('selected_model') or model
        reported_model = r.get('reported_model') or trace.get('reported_model') or None
        
        is_confirmed = False
        if reported_model and reported_model != resolved_model:
            display_model = f"{reported_model} (reported by provider)"
        else:
            display_model = resolved_model

        # Token accounting: preserve unknown/unavailable states, do not coerce missing to 0
        raw_prompt = r.get('prompt_tokens')
        raw_completion = r.get('completion_tokens')
        raw_total = r.get('token_usage')
        
        usage_source = r.get('usage_source') or trace.get('usage_source') or 'historical_total_only'
        snapshot = trace.get('provider_usage')
        if isinstance(snapshot, dict):
            raw_prompt = snapshot.get('prompt_tokens')
            raw_completion = snapshot.get('completion_tokens')
            raw_total = snapshot.get('total_tokens')
        explicit = usage_source == 'provider_reported'
        has_split = any(v is not None and (explicit or int(v) > 0) for v in (raw_prompt, raw_completion))
        has_total = raw_total is not None and (explicit or int(raw_total) > 0)
        if usage_source == 'unavailable':
            prompt_tokens = completion_tokens = total_tokens = None
        else:
            prompt_tokens = int(raw_prompt) if raw_prompt is not None and (explicit or int(raw_prompt) > 0) else None
            completion_tokens = int(raw_completion) if raw_completion is not None and (explicit or int(raw_completion) > 0) else None
            total_tokens = int(raw_total) if has_total else (
                prompt_tokens + completion_tokens if prompt_tokens is not None and completion_tokens is not None else None)
            if prompt_tokens is None and completion_tokens is None and total_tokens is None:
                usage_source = 'unavailable'

        raw_cost = float(r.get('cost') or 0.0)
        trace_cost_source = trace.get('cost_source')
        cat_entry = catalog_pricing.get((provider, resolved_model)) or catalog_pricing.get((provider, model))

        cost = None
        actual_cost = None
        estimated_cost = None
        cost_source = 'untracked'

        if total_tokens is not None and total_tokens > 0:
            if raw_cost > 0.0:
                cost = raw_cost
                if trace_cost_source == 'provider_reported':
                    actual_cost = raw_cost
                    cost_source = 'provider_reported'
                else:
                    estimated_cost = raw_cost
                    cost_source = trace_cost_source or 'catalog_estimated'
            elif cat_entry:
                p_rate = cat_entry['price_prompt']
                c_rate = cat_entry['price_completion']
                if p_rate > 0.0 or c_rate > 0.0:
                    if prompt_tokens is not None and completion_tokens is not None:
                        est = (prompt_tokens / 1000.0 * p_rate) + (completion_tokens / 1000.0 * c_rate)
                        cost = est
                        estimated_cost = est
                        cost_source = 'catalog_estimated'
                    else:
                        est = (total_tokens / 1000.0 * p_rate)
                        cost = est
                        estimated_cost = est
                        cost_source = 'estimated_from_total_tokens'
                elif cat_entry.get('is_free'):
                    cost = 0.0
                    cost_source = 'free_tier'
        elif raw_cost > 0.0 and trace_cost_source == 'provider_reported':
            cost = raw_cost
            actual_cost = raw_cost
            cost_source = 'provider_reported'

        availability = trace.get('token_availability')
        if isinstance(availability, dict):
            if availability.get('prompt_tokens') is False:
                prompt_tokens = None
            if availability.get('completion_tokens') is False:
                completion_tokens = None
            if availability.get('total_tokens') is False:
                total_tokens = None

        task_type = trace.get('task_type') or trace.get('requested_capability') or ''
        execution_role = trace.get('execution_role') or (
            'supervisor' if task_type in ('supervisor_prepare', 'supervisor_evaluate')  else 'executor'
        )

        return {
            'prompt_tokens': prompt_tokens,
            'completion_tokens': completion_tokens,
            'total_tokens': total_tokens,
            'has_split': has_split,
            'usage_source': usage_source,
            'cost': cost,
            'actual_cost': actual_cost,
            'estimated_cost': estimated_cost,
            'cost_source': cost_source,
            'cost_tracked': cost is not None,
            'execution_role': execution_role,
            'task_type': task_type,
            'requested_provider': trace.get('requested_provider') or provider,
            'requested_model': requested_model,
            'selected_provider': trace.get('selected_provider') or provider,
            'selected_model': resolved_model,
            'reported_model': reported_model,
            'display_model': display_model,
            'is_confirmed': is_confirmed,
            'finish_reason': trace.get('finish_reason'),
        }

    @staticmethod
    def classify_record(r: Dict[str, Any]) -> str:
        """Classify an execution record based on existing persisted fields."""
        provider = (r.get('provider') or '').strip().lower()
        model = (r.get('model') or '').strip().lower()

        if provider == 'test' or model == 'test-model':
            return 'synthetic_test'

        has_context = bool(
            r.get('builder_session_id') or
            r.get('job_id') or
            r.get('project_id') or
            r.get('workspace_id')
        )

        if provider in ('ai_credits', 'openrouter', 'replicate'):
            if has_context:
                return 'production'
            return 'standalone_probe'

        return 'unknown'

    def get_dashboard_metrics(self, days: int = 7) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {
                'overview': {
                    'total_tokens': None,
                    'total_cost': None,
                    'total_requests': None,
                    'is_tracked': False,
                    'cost_status': 'unavailable',
                    'error': 'Odoo client not connected'
                },
                'provider_breakdown': []
            }
        try:
            domain = []
            if days and days > 0:
                cutoff = (datetime.utcnow() - timedelta(days=days)).strftime('%Y-%m-%d %H:%M:%S')
                domain = [['create_date', '>=', cutoff]]

            # Query execution history within strict date window
            records = self._safe_search_history(client, domain, limit=1000, order='create_date desc')
            catalog_pricing = self._load_catalog_pricing(client)

            # Query generation jobs within the same strict 7d window
            job_records = []
            try:
                job_records = client.search_read(
                    self.JOB_MODEL,
                    domain,
                    ['id', 'status', 'create_date'],
                    limit=1000,
                    order='create_date desc'
                )
            except Exception:
                job_records = []

            # All-time failed jobs count (authoritative across database)
            job_all_time_failed = 0
            try:
                job_all_time_failed = client.count(self.JOB_MODEL, [['status', 'in', self.FAILED_STATES]])
            except Exception:
                job_all_time_failed = sum(1 for j in job_records if (j.get('status') or '') in self.FAILED_STATES)

            terminal_jobs = [
                j for j in job_records
                if (j.get('status') or '') in ('done', 'completed', 'failed', 'error')
            ]
            job_total_count = len(terminal_jobs)
            job_success_count = sum(1 for j in terminal_jobs if (j.get('status') or '') in ('done', 'completed'))
            job_failure_count = sum(1 for j in terminal_jobs if (j.get('status') or '') in ('failed', 'error'))
            job_success_rate = round(job_success_count / job_total_count * 100.0, 2) if job_total_count > 0 else None
            job_running_count = sum(1 for j in job_records if (j.get('status') or '') in self.RUNNING_STATES)
            job_queued_count = sum(1 for j in job_records if (j.get('status') or '') in self.QUEUE_STATES)

            # Economics and classification per execution record
            classified_records = [(r, self.classify_record(r), self._compute_record_economics(r, catalog_pricing)) for r in records]

            prod_records = [(r, ec) for r, c, ec in classified_records if c == 'production']
            test_records = [(r, ec) for r, c, ec in classified_records if c == 'synthetic_test']
            probe_records = [(r, ec) for r, c, ec in classified_records if c == 'standalone_probe']
            unknown_records = [(r, ec) for r, c, ec in classified_records if c == 'unknown']

            total_requests = len(records)
            prod_requests = len(prod_records)
            test_requests = len(test_records)
            probe_requests = len(probe_records)
            unknown_requests = len(unknown_records)

            # Token tracking: sum only records where tokens are tracked/known
            tracked_records = [ec for _, _, ec in classified_records if ec['total_tokens'] is not None]
            untracked_requests_count = total_requests - len(tracked_records)
            
            if tracked_records:
                total_tokens = sum(ec['total_tokens'] for ec in tracked_records)
                total_prompt_tokens = sum(ec['prompt_tokens'] for ec in tracked_records if ec['prompt_tokens'] is not None)
                total_completion_tokens = sum(ec['completion_tokens'] for ec in tracked_records if ec['completion_tokens'] is not None)
                split_tracked_requests = sum(1 for ec in tracked_records if ec['has_split'])
                historical_total_only_requests = sum(1 for ec in tracked_records if not ec['has_split'])
                is_tokens_tracked = True
            else:
                total_tokens = None
                total_prompt_tokens = None
                total_completion_tokens = None
                split_tracked_requests = 0
                historical_total_only_requests = 0
                is_tokens_tracked = False

            prod_tracked = [ec for _, ec in prod_records if ec['total_tokens'] is not None]
            prod_tokens = sum(ec['total_tokens'] for ec in prod_tracked) if prod_tracked else None

            # Raw LLM HTTP calls metrics
            failed_requests = sum(1 for r in records if r.get('status') != 'success')
            success_requests = sum(1 for r in records if r.get('status') == 'success')
            prod_failed = sum(1 for r, _ in prod_records if r.get('status') != 'success')
            prod_success = sum(1 for r, _ in prod_records if r.get('status') == 'success')

            overall_error_rate = (failed_requests / total_requests * 100.0) if total_requests > 0 else 0.0
            overall_success_rate = (success_requests / total_requests * 100.0) if total_requests > 0 else 0.0
            prod_error_rate = (prod_failed / prod_requests * 100.0) if prod_requests > 0 else None
            prod_success_rate = (prod_success / prod_requests * 100.0) if prod_requests > 0 else None

            # Cost semantics: aggregate actual vs estimated vs untracked
            cost_tracked_records = [ec for ec in tracked_records if ec['cost'] is not None]
            if cost_tracked_records:
                total_cost = sum(ec['cost'] for ec in cost_tracked_records)
                actual_cost = sum(ec['actual_cost'] for ec in cost_tracked_records if ec['actual_cost'] is not None)
                estimated_cost = sum(ec['estimated_cost'] for ec in cost_tracked_records if ec['estimated_cost'] is not None)
                if any(ec['cost'] > 0.0 for ec in cost_tracked_records):
                    cost_status = 'actual' if (actual_cost > 0 and estimated_cost == 0) else 'estimated'
                elif all(ec['cost_source'] == 'free_tier' for ec in cost_tracked_records):
                    cost_status = 'free'
                else:
                    cost_status = 'untracked'
            else:
                total_cost = None
                actual_cost = None
                estimated_cost = None
                cost_status = 'untracked'

            # Provider breakdown
            provider_groups: Dict[str, List[tuple]] = {}
            for r, c, ec in classified_records:
                p = r.get('provider') or 'unknown'
                provider_groups.setdefault(p, []).append((r, c, ec))

            provider_breakdown = []
            for p, p_items in provider_groups.items():
                p_reqs = len(p_items)
                p_fails = sum(1 for r, _, _ in p_items if r.get('status') != 'success')
                p_success = sum(1 for r, _, _ in p_items if r.get('status') == 'success')
                p_err = (p_fails / p_reqs * 100.0) if p_reqs > 0 else 0.0
                p_succ = (p_success / p_reqs * 100.0) if p_reqs > 0 else 0.0
                
                p_tracked = [ec for _, _, ec in p_items if ec['total_tokens'] is not None]
                p_tokens = sum(ec['total_tokens'] for ec in p_tracked) if p_tracked else None
                p_prompt_tokens = sum(ec['prompt_tokens'] for ec in p_tracked if ec['prompt_tokens'] is not None) if p_tracked else None
                p_completion_tokens = sum(ec['completion_tokens'] for ec in p_tracked if ec['completion_tokens'] is not None) if p_tracked else None
                
                p_cost_records = [ec for ec in p_tracked if ec['cost'] is not None]
                p_cost = sum(ec['cost'] for ec in p_cost_records) if p_cost_records else None
                p_actual_cost = sum(ec['actual_cost'] for ec in p_cost_records if ec['actual_cost'] is not None) if p_cost_records else None
                p_est_cost = sum(ec['estimated_cost'] for ec in p_cost_records if ec['estimated_cost'] is not None) if p_cost_records else None
                
                if p_cost is not None and p_cost > 0.0:
                    p_cost_status = 'actual' if (p_actual_cost and not p_est_cost) else 'estimated'
                elif p_cost_records and all(ec['cost_source'] == 'free_tier' for ec in p_cost_records):
                    p_cost_status = 'free'
                else:
                    p_cost_status = 'untracked'

                p_models = sorted({str(ec.get('display_model') or r.get('model') or 'unknown') for r, _, ec in p_items})
                
                classifications = [c for _, c, _ in p_items]
                is_synthetic_test = all(c == 'synthetic_test' for c in classifications)
                prod_count = sum(1 for c in classifications if c == 'production')
                probe_count = sum(1 for c in classifications if c == 'standalone_probe')
                synth_count = sum(1 for c in classifications if c == 'synthetic_test')
                
                if is_synthetic_test:
                    group_classification = 'synthetic_test'
                elif prod_count == p_reqs:
                    group_classification = 'production'
                elif probe_count == p_reqs:
                    group_classification = 'standalone_probe'
                else:
                    group_classification = 'mixed'

                display_name = 'AIcredits' if p == 'ai_credits' else ('OpenRouter' if p == 'openrouter' else ('Test Suite' if is_synthetic_test else p.capitalize()))
                provider_breakdown.append({
                    'provider': p,
                    'display_name': display_name,
                    'models': p_models,
                    'is_test': is_synthetic_test,
                    'classification': group_classification,
                    'requests': p_reqs,
                    'production_requests': prod_count,
                    'probe_requests': probe_count,
                    'synthetic_requests': synth_count,
                    'success_count': p_success,
                    'failure_count': p_fails,
                    'error_rate': round(p_err, 2),
                    'success_rate': round(p_succ, 2),
                    'tokens': p_tokens,
                    'prompt_tokens': p_prompt_tokens,
                    'completion_tokens': p_completion_tokens,
                    'cost': round(p_cost, 6) if p_cost is not None else None,
                    'actual_cost': round(p_actual_cost, 6) if p_actual_cost else None,
                    'estimated_cost': round(p_est_cost, 6) if p_est_cost else None,
                    'cost_status': p_cost_status,
                })

            return {
                'overview': {
                    'total_tokens': total_tokens,
                    'prompt_tokens': total_prompt_tokens,
                    'completion_tokens': total_completion_tokens,
                    'split_tracked_requests': split_tracked_requests,
                    'historical_total_only_requests': historical_total_only_requests,
                    'untracked_requests_count': untracked_requests_count,
                    'total_cost': round(total_cost, 6) if total_cost is not None else None,
                    'actual_cost': round(actual_cost, 6) if actual_cost is not None else None,
                    'estimated_cost': round(estimated_cost, 6) if estimated_cost is not None else None,
                    'cost_status': cost_status,
                    'cost_tracked': total_cost is not None,
                    
                    # LLM API requests
                    'total_requests': total_requests,
                    'success_count': success_requests,
                    'failure_count': failed_requests,
                    'overall_error_rate': round(overall_error_rate, 2),
                    'overall_success_rate': round(overall_success_rate, 2),
                    'production_requests': prod_requests,
                    'production_tokens': prod_tokens,
                    'production_success_count': prod_success,
                    'production_failure_count': prod_failed,
                    'production_error_rate': round(prod_error_rate, 2) if prod_error_rate is not None else None,
                    'production_success_rate': round(prod_success_rate, 2) if prod_success_rate is not None else None,
                    'test_requests': test_requests,
                    'probe_requests': probe_requests,
                    'unknown_requests': unknown_requests,
                    
                    # Pipeline Jobs metrics (strictly separated)
                    'job_total_count': job_total_count,
                    'job_success_count': job_success_count,
                    'job_failure_count': job_failure_count,
                    'job_success_rate': job_success_rate,
                    'job_running_count': job_running_count,
                    'job_queued_count': job_queued_count,
                    'job_all_time_failed': job_all_time_failed,
                    
                    'window_days': days,
                    'is_tracked': is_tokens_tracked or (total_requests > 0),
                    'has_production_data': prod_requests > 0,
                    'classification_contract': {
                        'persisted_field': None,
                        'strategy': 'contextual_inference',
                        'categories': ['production', 'synthetic_test', 'standalone_probe', 'unknown']
                    }
                },
                'provider_breakdown': provider_breakdown,
            }
        except Exception as e:
            return {
                'overview': {
                    'total_tokens': None,
                    'total_cost': None,
                    'total_requests': None,
                    'is_tracked': False,
                    'cost_status': 'unavailable',
                    'error': str(e)
                },
                'provider_breakdown': []
            }

    def get_executions(self, limit: int = 50, offset: int = 0) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {'data': [], 'total': 0, 'limit': limit, 'offset': offset, 'connected': False}
        try:
            records = self._safe_search_history(client, [], limit=limit, offset=offset, order='create_date desc')
            catalog_pricing = self._load_catalog_pricing(client)
            total = client.count(self.HISTORY_MODEL, [])
            items = []
            for r in records:
                p = r.get('provider', 'unknown')
                cls_type = self.classify_record(r)
                is_synthetic_test = (cls_type == 'synthetic_test')
                ec = self._compute_record_economics(r, catalog_pricing)
                items.append({
                    'id': str(r['id']),
                    'executionId': r.get('execution_id', ''),
                    'provider': p,
                    'classification': cls_type,
                    'isTest': is_synthetic_test,
                    'isProduction': (cls_type == 'production'),
                    'model': ec['display_model'],
                    'requestedModel': ec['requested_model'],
                    'resolvedModel': ec['selected_model'],
                    'reportedModel': ec['reported_model'],
                    'isConfirmed': ec['is_confirmed'],
                    'executionRole': ec['execution_role'],
                    'taskType': ec['task_type'],
                    'status': r.get('status', 'unknown'),
                    'failureCategory': r.get('failure_classification') or ('provider_error' if r.get('status') != 'success' else None),
                    'latency': round(float(r.get('latency') or 0.0), 3),
                    'cost': round(ec['cost'], 6) if ec['cost'] is not None else None,
                    'costStatus': ec['cost_source'],
                    'tokenUsage': ec['total_tokens'],
                    'promptTokens': ec['prompt_tokens'],
                    'completionTokens': ec['completion_tokens'],
                    'usageSource': ec['usage_source'],
                    'retryCount': int(r.get('retry_count', 0) or 0),
                    'createdAt': str(r.get('create_date', '')),
                    'errorMessage': r.get('error_message', ''),
                    'sessionId': r.get('builder_session_id', [None])[0] if isinstance(r.get('builder_session_id'), (list, tuple)) else r.get('builder_session_id'),
                })
            return {'data': items, 'total': total, 'limit': limit, 'offset': offset, 'connected': True}
        except Exception:
            return {'data': [], 'total': 0, 'limit': limit, 'offset': offset, 'connected': False}

    def get_token_usage(self, hours: int = 24) -> Dict[str, Any]:
        metrics = self.get_dashboard_metrics(days=max(1, hours // 24))
        overview = metrics.get('overview', {})
        return {
            'total_tokens': overview.get('total_tokens'),
            'total_cost': overview.get('total_cost'),
            'hours': hours,
            'is_tracked': overview.get('is_tracked', False),
            'provider_breakdown': metrics.get('provider_breakdown', [])
        }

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
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            records = self._safe_search_history(client, [], limit=500)
            catalog_pricing = self._load_catalog_pricing(client)
            model_map: Dict[str, Dict[str, Any]] = {}
            for r in records:
                ec = self._compute_record_economics(r, catalog_pricing)
                m = ec['display_model']
                entry = model_map.setdefault(m, {
                    'model': m,
                    'provider': r.get('provider', 'unknown'),
                    'isConfirmed': ec['is_confirmed'],
                    'reportedModel': ec['reported_model'],
                    'requests': 0,
                    'tokens': 0,
                    'cost': 0.0,
                })
                entry['requests'] += 1
                if ec['total_tokens'] is not None:
                    entry['tokens'] += ec['total_tokens']
                if ec['cost'] is not None:
                    entry['cost'] += ec['cost']
            return list(model_map.values())
        except Exception:
            return []
