import os
import requests
from typing import Dict, Any, Optional
from config.db import get_db
from cryptography.fernet import Fernet

# Initialize Fernet encryption key
KEY_FILE = os.path.join(os.path.dirname(__file__), '..', 'secret.key')
if not os.path.exists(KEY_FILE):
    key = Fernet.generate_key()
    with open(KEY_FILE, 'wb') as f:
        f.write(key)
else:
    with open(KEY_FILE, 'rb') as f:
        key = f.read()

cipher = Fernet(key)

OPENROUTER_VALIDATE_URL = "https://openrouter.ai/api/v1/auth/key"
REPLICATE_VALIDATE_URL = "https://api.replicate.com/v1/account"


class ProviderAdapter:
    def _encrypt(self, value: str) -> str:
        if not value:
            return ''
        return cipher.encrypt(value.encode()).decode()

    def _decrypt(self, value: str) -> str:
        if not value:
            return ''
        try:
            return cipher.decrypt(value.encode()).decode()
        except Exception:
            return ''

    def get_provider(self, provider_id: str) -> Optional[Dict[str, Any]]:
        conn = get_db()
        row = conn.execute('SELECT * FROM providers WHERE provider_id = ?', (provider_id,)).fetchone()
        conn.close()
        if row:
            data = dict(row)
            # Decrypt api_key but never expose the raw value; mask it
            raw_key = self._decrypt(data.get('api_key', ''))
            data['api_key'] = '●' * 8 if raw_key else ''
            data['is_configured'] = bool(raw_key)
            return data
        return {'provider_id': provider_id, 'api_key': '', 'default_model': '', 'fallback_model': '', 'base_url': '', 'is_configured': False}

    def get_provider_raw_key(self, provider_id: str) -> str:
        """Internal method — returns the actual API key for making real requests."""
        conn = get_db()
        row = conn.execute('SELECT api_key FROM providers WHERE provider_id = ?', (provider_id,)).fetchone()
        conn.close()
        if row and row['api_key']:
            return self._decrypt(row['api_key'])
        return ''

    def save_provider(self, provider_id: str, data: Dict[str, Any]):
        conn = get_db()
        existing_raw = self.get_provider_raw_key(provider_id)

        api_key = data.get('api_key', '')
        # If masked value sent back, keep the existing key
        if api_key.startswith('●') or api_key == '':
            api_key = existing_raw
        encrypted_key = self._encrypt(api_key)

        default_model = data.get('default_model', '')
        fallback_model = data.get('fallback_model', '')
        base_url = data.get('base_url', '')

        existing_row = conn.execute('SELECT provider_id FROM providers WHERE provider_id = ?', (provider_id,)).fetchone()
        if existing_row:
            conn.execute(
                'UPDATE providers SET api_key=?, default_model=?, fallback_model=?, base_url=? WHERE provider_id=?',
                (encrypted_key, default_model, fallback_model, base_url, provider_id)
            )
        else:
            conn.execute(
                'INSERT INTO providers (provider_id, api_key, default_model, fallback_model, base_url) VALUES (?,?,?,?,?)',
                (provider_id, encrypted_key, default_model, fallback_model, base_url)
            )
        conn.commit()
        conn.close()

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
