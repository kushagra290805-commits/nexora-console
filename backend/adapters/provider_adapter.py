"""Existing provider boundary: diagnostics use GET only and claim only the tested operation."""
import requests
from services.provider_configuration_service import provider_configuration_service


class ProviderAdapter:
    def get_all_providers(self):
        return provider_configuration_service.get_all_providers()

    def get_provider(self, provider_id):
        return provider_configuration_service.get_provider_config(provider_id)

    def get_provider_raw_key(self, provider_id):
        return provider_configuration_service.get_provider_raw_key(provider_id)

    def save_provider(self, provider_id, data, actor=None):
        provider_configuration_service.save_provider_config(provider_id, data, actor)

    def test_connection(self, provider_id):
        endpoints = {'ai_credits': ('https://api.aicredits.in/v1/models', 'catalog_get'),
                     'openrouter': ('https://openrouter.ai/api/v1/auth/key', 'credential_metadata_get'),
                     'replicate': ('https://api.replicate.com/v1/account', 'account_get')}
        raw_key = self.get_provider_raw_key(provider_id)
        result = {'success': False, 'health_state': 'not_configured', 'error': None,
                  'tested_operation': None, 'observed_capabilities': []}
        if not raw_key:
            result['error'] = 'No inference credential configured'
            return result
        if provider_id not in endpoints:
            result.update(health_state='unsupported_capability', error='No read-only diagnostic implemented')
            return result
        url, operation = endpoints[provider_id]
        result['tested_operation'] = operation
        try:
            resp = requests.get(url, headers={'Authorization':
                f"{'Token' if provider_id == 'replicate' else 'Bearer'} {raw_key}"}, timeout=10, allow_redirects=False)
            if resp.status_code == 200:
                data = resp.json()
                if not isinstance(data, dict):
                    raise ValueError('Malformed response')
                result.update(success=True, health_state='healthy_tested_operation',
                    label=f'{operation} succeeded; inference and model access remain untested',
                    observed_capabilities=[operation])
            else:
                state = {401: 'authentication_failure', 403: 'permission_failure',
                         404: 'unsupported_capability', 429: 'rate_limited'}.get(resp.status_code,
                         'provider_unavailable' if resp.status_code >= 500 else 'unknown_stale')
                result.update(health_state=state, error=f'HTTP {resp.status_code}')
        except requests.RequestException:
            result.update(health_state='provider_unavailable', error='Read-only diagnostic could not reach provider')
        except (ValueError, TypeError):
            result.update(health_state='unknown_stale', error='Malformed diagnostic response')
        return result
