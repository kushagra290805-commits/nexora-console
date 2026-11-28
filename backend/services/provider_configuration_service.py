"""Console workflow over the existing Odoo registry; no local configuration store."""
import os
from datetime import datetime, timezone
from typing import Any, Dict
from adapters.odoo_client import get_odoo_client

REGISTRY = 'nexora.provider.registry'
MODEL_FIELDS = {'default_model': 'default_model_id', 'executor_model': 'default_code_model_id',
                'supervisor_model': 'default_reasoning_model_id'}


class ProviderConfigurationService:
    def _registry(self, provider_id):
        client = get_odoo_client()
        if not client.is_connected():
            raise RuntimeError('Odoo configuration is unavailable')
        rows = client.search_read(REGISTRY, [['provider_id', '=', provider_id], ['category', '=', 'ai']],
            ['id', 'provider_id', 'name', 'api_key', 'management_key', 'base_url', 'is_active',
             'health_status', 'last_checked', 'supported_endpoints_json', *MODEL_FIELDS.values()], limit=1)
        if not rows:
            raise ValueError('Unknown AI provider')
        return client, rows[0]

    @staticmethod
    def _environment_management_key():
        return (os.environ.get('AICREDITS_MANAGEMENT_KEY') or
                os.environ.get('NEXORA_AICREDITS_MANAGEMENT_KEY') or '').strip()

    def get_provider_raw_management_key(self, provider_id):
        if provider_id == 'ai_credits' and self._environment_management_key():
            return self._environment_management_key()
        client, reg = self._registry(provider_id)
        value = reg.get('management_key') or ''
        if value.startswith('fernet:'):
            return client.call(REGISTRY, 'resolve_management_credential', [[reg['id']]])
        return value.strip()  # backward-compatible legacy stored key, upgraded on replacement

    def get_provider_raw_key(self, provider_id):
        client, reg = self._registry(provider_id)
        value = reg.get('api_key') or ''
        return client.call(REGISTRY, 'resolve_inference_credential', [[reg['id']]]) if value.startswith('fernet:') else value

    def get_provider_config(self, provider_id) -> Dict[str, Any]:
        client, reg = self._registry(provider_id)
        env = provider_id == 'ai_credits' and bool(self._environment_management_key())
        stored = reg.get('management_key') or ''
        result = {k: reg.get(k) for k in ('provider_id', 'name', 'base_url', 'is_active', 'last_checked')}
        result.update(is_configured=bool(reg.get('api_key')), has_api_key=bool(reg.get('api_key')),
            has_management_key=bool(env or stored),
            management_key_source='environment' if env else ('protected_stored' if stored else 'absent'),
            management_key_encrypted=stored.startswith('fernet:'),
            inference_key_encrypted=(reg.get('api_key') or '').startswith('fernet:'),
            inference_key_source='protected_stored' if reg.get('api_key') else 'absent',
            configuration_source='odoo_registry')
        catalog = client.search_read('nexora.ai_model_catalog',
            [['provider', '=', provider_id], ['status', '=', 'active']],
            ['id', 'model_id', 'name', 'supports_tool_calling', 'supports_vision', 'supports_json', 'supports_reasoning'], limit=2000)
        result['permitted_models'] = catalog
        by_id = {r['id']: r['model_id'] for r in catalog}
        for key, field in MODEL_FIELDS.items():
            value = reg.get(field)
            result[key] = by_id.get(value[0] if isinstance(value, (list, tuple)) and value else value, '')
        checked = reg.get('last_checked')
        state = reg.get('health_status') or 'configured_untested'
        if not reg.get('api_key'):
            state = 'not_configured'
        elif not checked:
            state = 'configured_untested'
        else:
            try:
                age = datetime.now(timezone.utc) - datetime.fromisoformat(str(checked)).replace(tzinfo=timezone.utc)
                if age.total_seconds() > 3600:
                    state = 'unknown_stale'
            except (ValueError, TypeError):
                state = 'unknown_stale'
        known = {'not_configured', 'configured_untested', 'healthy_tested_operation', 'authentication_failure',
                 'permission_failure', 'unsupported_capability', 'rate_limited', 'provider_unavailable', 'unknown_stale'}
        result['health_state'] = state if state in known else 'unknown_stale'
        import json
        try:
            evidence = json.loads(reg.get('supported_endpoints_json') or '{}')
        except (ValueError, TypeError):
            evidence = {}
        if not isinstance(evidence, dict):
            evidence = {}
        result['tested_operation'] = evidence.get('tested_operation')
        result['last_error'] = evidence.get('error')
        result['observed_capabilities'] = evidence.get('observed_capabilities', [])
        return result

    def save_provider_config(self, provider_id, data, actor=None):
        client, reg = self._registry(provider_id)
        if provider_id == 'ai_credits' and self._environment_management_key() and (
                data.get('management_key', '').strip() or data.get('clear_management_key')):
            raise ValueError('Environment override is active. Remove it in deployment configuration before replacing or clearing the stored management key.')
        # Odoo validates model assignments and commits configuration + audit atomically.
        client.call(REGISTRY, 'configure_from_console', [[reg['id']], data, (actor or {}).get('uid')])

    def record_check(self, provider_id, result, actor):
        client, reg = self._registry(provider_id)
        client.call(REGISTRY, 'record_console_check', [[reg['id']], result, actor.get('uid')])

    def get_all_providers(self):
        client = get_odoo_client()
        if not client.is_connected():
            raise RuntimeError('Odoo configuration is unavailable')
        rows = client.search_read(REGISTRY, [['category', '=', 'ai']], ['provider_id'], limit=100)
        return [self.get_provider_config(r['provider_id']) for r in rows]

    def get_audit(self):
        return get_odoo_client().search_read('nexora.provider.audit.log',
            [['provider_id.category', '=', 'ai']], ['provider_id', 'user_id', 'action', 'details', 'create_date'],
            limit=30, order='create_date desc')


provider_configuration_service = ProviderConfigurationService()
