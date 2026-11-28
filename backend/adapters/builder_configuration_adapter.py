from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client


class BuilderConfigurationAdapter:
    """Adapter for reading nexora.builder_configuration records."""

    MODEL = 'nexora.builder_configuration'
    FIELDS = ['id', 'name', 'configuration_uuid', 'semantic_version', 'status', 'environment', 'description']

    def _metadata_validation(self, client, record: Dict[str, Any]) -> Dict[str, str]:
        """Reuse the read-only owner used before planning/generation, not a parser."""
        unknown = {'status': 'unknown', 'reason': 'Metadata could not be checked. Refresh configurations before choosing.'}
        if (type(record.get('id')) is not int or record['id'] <= 0 or
                any(not isinstance(record.get(key), str) or not record[key]
                    for key in ('name', 'semantic_version', 'environment'))):
            return unknown
        try:
            result = client.call('nexora.builder_configuration_service', 'validate_configuration', [record['id']])
        except Exception as exc:
            # OdooClient preserves JSON-RPC error data in Exception.args[0].
            # Only that named business rejection is invalid; access/transport,
            # missing-owner and malformed errors remain unverified.
            data = exc.args[0] if exc.args and isinstance(exc.args[0], dict) else {}
            if data.get('name') == 'odoo.exceptions.ValidationError':
                reason = data.get('message')
                if (not isinstance(reason, str) or not reason.strip() or len(reason) > 300 or
                        '\n' in reason or '\r' in reason or 'Traceback' in reason):
                    reason = 'Configuration metadata was rejected.'
                return {'status': 'invalid', 'reason': reason}
            return unknown
        return {'status': 'valid'} if result is True else unknown

    def _to_dto(self, record: Dict[str, Any], client=None) -> Dict[str, Any]:
        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'configurationUuid': record.get('configuration_uuid', ''),
            'semanticVersion': record.get('semantic_version') or '',
            'status': record.get('status', 'draft'),
            'environment': record.get('environment') or '',
            'description': record.get('description') or '',
            'metadataValidation': self._metadata_validation(client, record) if client else {'status': 'unknown'},
        }

    def get_all(self, status: Optional[str] = None) -> List[Dict[str, Any]]:
        """Return all builder configurations, optionally filtered by status."""
        client = get_odoo_client()
        domain: list = []
        if status:
            domain.append(['status', '=', status])
        records = client.search_read(self.MODEL, domain, self.FIELDS, order='name asc')
        return [self._to_dto(r, client) for r in records]

    def get_by_id(self, config_id: int) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        records = client.read(self.MODEL, [config_id], self.FIELDS)
        if records:
            return self._to_dto(records[0], client)
        return None
