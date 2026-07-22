from typing import Dict, Any, Optional
from adapters.odoo_client import get_odoo_client

class ProviderConfigurationService:
    """
    Service responsible for reading and persisting AI Provider configurations.
    Maintains Odoo `ir.config_parameter` as the single source of truth.
    """

    def get_provider_config(self, provider_id: str) -> Dict[str, Any]:
        """
        Retrieves all configuration parameters for a given provider from Odoo.
        """
        client = get_odoo_client()
        if not client.is_connected():
            return {
                'provider_id': provider_id,
                'api_key': '',
                'default_model': '',
                'fallback_model': '',
                'base_url': '',
                'is_configured': False
            }

        # Query all keys matching nexora.{provider_id}.%
        params = client.search_read(
            'ir.config_parameter', 
            [['key', 'ilike', f'nexora.{provider_id}.%']], 
            ['key', 'value']
        )
        
        config_map = {p['key'].replace(f'nexora.{provider_id}.', ''): p['value'] for p in params}
        raw_key = config_map.get('api_key', '')

        return {
            'provider_id': provider_id,
            'api_key': '●' * 8 if raw_key else '',
            'default_model': config_map.get('default_model', ''),
            'fallback_model': config_map.get('fallback_model', ''),
            'base_url': config_map.get('base_url', ''),
            'is_configured': bool(raw_key)
        }

    def get_provider_raw_key(self, provider_id: str) -> str:
        """
        Internal method to fetch the raw API key for making actual requests.
        """
        client = get_odoo_client()
        if not client.is_connected():
            return ''
        
        params = client.search_read(
            'ir.config_parameter', 
            [['key', '=', f'nexora.{provider_id}.api_key']], 
            ['value']
        )
        if params and params[0].get('value'):
            return params[0]['value']
        return ''

    def save_provider_config(self, provider_id: str, data: Dict[str, Any]) -> None:
        """
        Saves provider configuration back to Odoo ir.config_parameter.
        """
        client = get_odoo_client()
        if not client.is_connected():
            return

        existing_raw = self.get_provider_raw_key(provider_id)
        
        api_key = data.get('api_key', '')
        if api_key.startswith('●') or not api_key:
            api_key = existing_raw

        payload = {
            'api_key': api_key,
            'default_model': data.get('default_model', ''),
            'fallback_model': data.get('fallback_model', ''),
            'base_url': data.get('base_url', '')
        }

        for k, v in payload.items():
            if v is not None:
                client.call('ir.config_parameter', 'set_param', [f'nexora.{provider_id}.{k}', str(v)])

provider_configuration_service = ProviderConfigurationService()
