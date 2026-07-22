import requests
from typing import Dict, Any, Optional
from services.provider_configuration_service import provider_configuration_service

OPENROUTER_VALIDATE_URL = "https://openrouter.ai/api/v1/auth/key"
REPLICATE_VALIDATE_URL = "https://api.replicate.com/v1/account"

class ProviderAdapter:
    def get_provider(self, provider_id: str) -> Optional[Dict[str, Any]]:
        return provider_configuration_service.get_provider_config(provider_id)

    def get_provider_raw_key(self, provider_id: str) -> str:
        """Internal method — returns the actual API key for making real requests."""
        return provider_configuration_service.get_provider_raw_key(provider_id)

    def save_provider(self, provider_id: str, data: Dict[str, Any]):
        provider_configuration_service.save_provider_config(provider_id, data)

    def test_connection(self, provider_id: str) -> Dict[str, Any]:
        raw_key = self.get_provider_raw_key(provider_id)
        if not raw_key:
            return {'success': False, 'error': 'No API key configured'}

        try:
            if provider_id == 'openrouter':
                resp = requests.get(
                    OPENROUTER_VALIDATE_URL,
                    headers={'Authorization': f'Bearer {raw_key}'},
                    timeout=10
                )
                if resp.status_code == 200:
                    data = resp.json().get('data', {})
                    return {
                        'success': True,
                        'label': data.get('label', ''),
                        'limit': data.get('limit'),
                        'usage': data.get('usage'),
                    }
                return {'success': False, 'error': f'HTTP {resp.status_code}: {resp.text[:200]}'}

            elif provider_id == 'replicate':
                resp = requests.get(
                    REPLICATE_VALIDATE_URL,
                    headers={'Authorization': f'Token {raw_key}'},
                    timeout=10
                )
                if resp.status_code == 200:
                    data = resp.json()
                    return {'success': True, 'username': data.get('username', ''), 'type': data.get('type', '')}
                return {'success': False, 'error': f'HTTP {resp.status_code}'}

            else:
                # Generic: just check if key exists
                return {'success': True}
        except requests.exceptions.Timeout:
            return {'success': False, 'error': 'Connection timed out'}
        except requests.exceptions.ConnectionError:
            return {'success': False, 'error': 'Network connection failed'}
        except Exception as e:
            return {'success': False, 'error': str(e)}
