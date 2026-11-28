"""Read-only AICredits control plane. Contract: https://aicredits.in/docs/management-api.
Account totals are never added to execution totals. Missing fields remain unknown.
"""
import hashlib
import math
import re
import time
import json
from datetime import datetime, timezone
from urllib.parse import quote
import requests
from services.provider_configuration_service import provider_configuration_service
from adapters.odoo_client import get_odoo_client

DEFAULT_MANAGEMENT_BASE_URL = 'https://api.aicredits.in/api/v1/mgmt'
MANAGEMENT_TIMEOUT = 10
MAX_RETRIES = 2
MAX_PAGINATION_LIMIT = 100
MAX_RECONCILIATION_PAGES = 5


def number(value, signed=False):
    if value is None or isinstance(value, bool):
        return None
    try:
        value = float(value)
        return value if math.isfinite(value) and (signed or value >= 0) else None
    except (TypeError, ValueError):
        return None


def first(data, *keys):
    return next((data[k] for k in keys if data.get(k) is not None), None)


class AICreditsManagementClient:
    def __init__(self, base_url=None, management_key=None):
        self._custom_base_url = base_url
        self._custom_key = management_key
        self._cache = {}
        self._credential_fingerprint = None

    def _get_base_url(self):
        # Never derive a credential-bearing management origin from an inference URL.
        return (self._custom_base_url or DEFAULT_MANAGEMENT_BASE_URL).rstrip('/')

    def _get_management_key(self):
        return self._custom_key if self._custom_key is not None else provider_configuration_service.get_provider_raw_management_key('ai_credits')

    def is_configured(self):
        try:
            return bool(self._get_management_key())
        except Exception:
            return False

    def invalidate_cache(self):
        self._cache.clear()
        self._credential_fingerprint = None

    def _request_get(self, endpoint, params=None, required_scope='usage:read'):
        try:
            key = self._get_management_key()
        except Exception:
            return self._error('CONFIGURATION_UNAVAILABLE', required_scope)
        if not key:
            return self._error('MISSING_MANAGEMENT_KEY', required_scope, configured=False)
        for attempt in range(MAX_RETRIES + 1):
            try:
                response = requests.get(f'{self._get_base_url()}/{endpoint.lstrip("/")}',
                    headers={'Authorization': f'Bearer {key}', 'Accept': 'application/json'},
                    params=params, timeout=MANAGEMENT_TIMEOUT, allow_redirects=False)
                code = response.status_code
                if code == 200:
                    try:
                        payload = response.json()
                    except ValueError:
                        return self._error('MALFORMED_RESPONSE', required_scope)
                    if not isinstance(payload, dict):
                        return self._error('MALFORMED_RESPONSE', required_scope)
                    if payload.get('error'):
                        return self._error('UPSTREAM_API_ERROR', required_scope)
                    return payload
                if code in (429, 500, 502, 503, 504) and attempt < MAX_RETRIES:
                    time.sleep(min(2 ** attempt, 4))
                    continue
                error = {401: 'UNAUTHORIZED', 403: 'INSUFFICIENT_SCOPE', 429: 'RATE_LIMITED'}.get(code,
                    'SERVER_ERROR' if code >= 500 else f'HTTP_{code}')
                return self._error(error, required_scope, status_code=code)
            except requests.Timeout:
                error = 'TIMEOUT'
            except requests.RequestException:
                error = 'NETWORK_ERROR'
            if attempt < MAX_RETRIES:
                time.sleep(min(2 ** attempt, 4))
        return self._error(error, required_scope)

    @staticmethod
    def _error(error, scope=None, configured=True, status_code=None):
        return {'configured': configured, 'error': error, 'message': error.replace('_', ' ').capitalize(),
                'required_scope': scope, 'status_code': status_code, 'source': 'aicredits_management_api'}

    def _cached(self, cache_key, endpoint, scope, normalize, ttl=120, params=None, force=False):
        # Cache must never cross an account/credential replacement or removal.
        try:
            fingerprint = hashlib.sha256(self._get_management_key().encode()).digest()
        except Exception:
            return self._error('CONFIGURATION_UNAVAILABLE', scope)
        if fingerprint != self._credential_fingerprint:
            self.invalidate_cache()
            self._credential_fingerprint = fingerprint
        cached = self._cache.get(cache_key)
        now = time.time()
        if cached and now - cached['time'] < ttl and not force:
            return dict(cached['data'])
        res = self._request_get(endpoint, params, scope)
        if not res.get('error'):
            try:
                result = normalize(res)
            except (ValueError, TypeError, KeyError, AttributeError):
                res = self._error('MALFORMED_RESPONSE', scope)
            else:
                result.update(configured=True, error=None, is_stale=False,
                    cached_at=datetime.now(timezone.utc).isoformat(), source='aicredits_management_api')
                if len(self._cache) >= 128:
                    self._cache.pop(next(iter(self._cache), ''), None)
                self._cache[cache_key] = {'time': now, 'data': result}
                return result
        # Authentication changes must never expose previous account data.
        if cached and now - cached['time'] < 3600 and res.get('error') not in ('UNAUTHORIZED', 'INSUFFICIENT_SCOPE', 'MISSING_MANAGEMENT_KEY'):
            return {**cached['data'], 'is_stale': True, 'error': res['error'], 'error_warning': res['message']}
        return res

    def get_wallet(self, force_refresh=False):
        def normalize(res):
            balance = number(res.get('balance_inr'))
            if balance is None:
                raise ValueError('Missing documented balance')
            return {'balance': balance, 'currency': res.get('currency'),
                    'low_balance_warning': res.get('low_balance') if isinstance(res.get('low_balance'), bool) else None}
        return self._cached('wallet', '/wallet', 'wallet:read', normalize, ttl=60, force=force_refresh)

    def get_usage_statistics(self, days=7, force_refresh=False):
        def normalize(res):
            # Documentation promises all-time and today, not arbitrary day windows.
            data = res.get('all_time') if isinstance(res.get('all_time'), dict) else res
            out = {key: number(data.get(key)) for key in ('total_requests', 'total_tokens', 'prompt_tokens',
                'completion_tokens', 'total_cost_inr', 'total_cost_usd')}
            # Live aggregate `total_cost` has no currency field. Preserve its value
            # without assigning the wallet's currency to a different response.
            out['reported_cost'] = number(data.get('total_cost'))
            out['cost_currency'] = data.get('currency')
            out['period'] = 'all_time'
            out['schema_verified'] = any(value is not None for value in out.values() if isinstance(value, (int, float)))
            if not out['schema_verified']:
                raise ValueError('Missing statistics')
            return out
        return self._cached('stats', '/usage/stats', 'usage:read', normalize, ttl=300, force=force_refresh)

    @staticmethod
    def _rows(res, *keys):
        rows = first(res, *keys)
        if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
            raise ValueError('Unrecognized list response')
        return rows

    def _page(self, endpoint, scope, limit, offset, keys, transform, force=False, model=None):
        limit = max(1, min(int(limit), MAX_PAGINATION_LIMIT))
        offset = max(0, min(int(offset), 10000))
        # Existing Console API accepts offsets; official upstream API uses pages.
        if offset % limit:
            return self._error('INVALID_PAGE_OFFSET', scope)
        page = offset // limit + 1
        params = {'page': page, 'limit': limit}
        if model:
            params['model'] = model
        def normalize(res):
            rows = self._rows(res, *keys)
            total = number(res.get('total'))
            pages = number(res.get('total_pages'))
            return {'items': [transform(r) for r in rows[:limit]], 'total': total, 'page': page,
                'limit': limit, 'offset': offset,
                'has_more': page < pages if pages is not None else (offset + len(rows) < total if total is not None else len(rows) == limit)}
        return self._cached(f'{endpoint}:{page}:{limit}:{model}', endpoint, scope, normalize,
            params=params, force=force)

    def get_usage_logs(self, limit=50, offset=0, start_date=None, end_date=None, model=None):
        def transform(row):
            # ID values are retained as observed; no inferred model identity or cost conversion.
            return {'request_id': str(first(row, 'request_id', 'id') or ''),
                'timestamp': first(row, 'created_at', 'timestamp'), 'model': row.get('model'),
                'prompt_tokens': number(first(row, 'prompt_tokens', 'input_tokens')),
                'completion_tokens': number(first(row, 'completion_tokens', 'output_tokens')),
                'total_tokens': number(row.get('total_tokens')), 'cost_inr': number(row.get('cost_inr')),
                'cost_usd': number(row.get('cost_usd')), 'status': row.get('status'),
                'usage_source': 'aicredits_billed'}
        result = self._page('/usage', 'usage:read', limit, offset, ('usage', 'logs', 'items', 'data'), transform, model=model)
        return {**result, 'period': 'account_page', 'date_filter_applied': False}

    def get_daily_spending(self, days=30, force_refresh=False):
        def normalize(res):
            rows = self._rows(res, 'daily_usage', 'daily', 'items', 'data')
            return {'items': [{'date': row.get('date'), 'cost_inr': number(row.get('cost_inr')),
                'reported_cost': number(row.get('cost')), 'cost_currency': row.get('currency', res.get('currency'))}
                for row in rows[:31]], 'period': 'last_30_days'}
        return self._cached('daily', '/usage/daily', 'usage:read', normalize, ttl=300, force=force_refresh)

    def get_model_costs(self, days=7, force_refresh=False):
        def normalize(res):
            rows = self._rows(res, 'model_costs', 'models', 'items', 'data')
            return {'items': [{**{key: row.get(key) if key == 'model' else number(row.get(key)) for key in
                ('model', 'total_tokens', 'total_requests', 'cost_inr', 'cost_usd')},
                'reported_cost': number(row.get('cost')), 'cost_currency': row.get('currency', res.get('currency'))}
                for row in rows[:500]], 'period': 'account_reported'}
        return self._cached('models', '/usage/cost-per-model', 'usage:read', normalize, ttl=300, force=force_refresh)

    def get_transactions(self, limit=20, offset=0, force_refresh=False):
        def transform(row):
            return {key: number(row.get(key), signed=True) if key == 'amount' else row.get(key) for key in
                    ('id', 'type', 'amount', 'currency', 'status', 'created_at', 'description')}
        return self._page('/transactions', 'transactions:read', limit, offset, ('transactions',), transform, force_refresh)

    def get_request_details(self, request_id):
        if not re.fullmatch(r'[A-Za-z0-9_.:-]{1,200}', request_id):
            return self._error('INVALID_REQUEST_ID')
        def normalize(res):
            data = res.get('data') if isinstance(res.get('data'), dict) else res
            if not (data.get('id') or data.get('request_id')):
                raise ValueError('Missing billed request identity')
            result = {key: data.get(key) if key in ('id', 'request_id', 'model', 'status', 'finish_reason') else number(data.get(key)) for key in
                ('id', 'request_id', 'model', 'status', 'finish_reason', 'prompt_tokens', 'completion_tokens', 'total_tokens', 'cost_inr', 'cost_usd', 'latency', 'generation_time_ms')}
            if result['latency'] is None and result['generation_time_ms'] is not None:
                result['latency'] = result['generation_time_ms'] / 1000
            return result
        return self._cached('request:' + request_id, '/requests/' + quote(request_id, safe=''), 'usage:read', normalize)

    def reconcile_usage(self, days=7):
        billed, seen = [], set()
        partial = False
        for page in range(MAX_RECONCILIATION_PAGES):
            result = self.get_usage_logs(limit=100, offset=page * 100)
            if result.get('error'):
                return {**result, 'status': 'api_error'}
            for row in result.get('items', []):
                rid = row.get('request_id')
                if rid and rid in seen:
                    continue
                if rid:
                    seen.add(rid)
                billed.append(row)
            partial = result.get('has_more', False)
            if not partial:
                break
        try:
            client = get_odoo_client()
            if not client.is_connected():
                raise RuntimeError()
            local = client.search_read('nexora.ai_execution_history', [['provider', '=', 'ai_credits']],
                ['id', 'execution_id', 'resolution_trace', 'usage_source', 'token_usage'], limit=2000, order='create_date desc')
        except Exception:
            return {**self._error('LOCAL_TELEMETRY_UNAVAILABLE'), 'status': 'local_error'}
        # Provider response IDs are not documented as billing IDs. Only an explicitly
        # verified billing identifier can reconcile; local execution/request UUIDs cannot.
        index, ambiguous = {}, set()
        for row in local:
            try:
                trace = json.loads(row.get('resolution_trace') or '{}')
                rid = trace.get('aicredits_billed_request_id') if trace.get('billing_identifier_verified') is True else None
                if rid:
                    if rid in index:
                        ambiguous.add(rid)
                    index[rid] = row
            except (ValueError, TypeError, AttributeError):
                continue
        matches = [dict(row, nexora_execution_id=index[row['request_id']]['execution_id']) for row in billed
                   if row['request_id'] in index and row['request_id'] not in ambiguous]
        return {'configured': True, 'status': 'partial' if partial or len(local) == 2000 else ('matched_sample' if matches else 'identifier_verification_pending'),
            'source': 'aicredits_management_api', 'period': 'bounded_account_sample', 'is_stale': False,
            'message': 'Response IDs are observed metadata; billing-ID equivalence requires verified upstream evidence.',
            'total_local_records': len(local), 'total_billed_records': len(billed), 'matched_count': len(matches),
            'unmatched_billed_count': len(billed) - len(matches), 'unmatched_local_count': len(local) - len(matches),
            'matched_samples': matches[:20], 'matched_billed_tokens': sum(r['total_tokens'] for r in matches) if matches and all(r['total_tokens'] is not None for r in matches) else None,
            'cached_at': result.get('cached_at'), 'partial': partial or len(local) == 2000}


aicredits_management_client = AICreditsManagementClient()
