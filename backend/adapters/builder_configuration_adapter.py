from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client


class BuilderConfigurationAdapter:
    """Adapter for reading nexora.builder_configuration records."""

    MODEL = 'nexora.builder_configuration'
    FIELDS = ['id', 'name', 'configuration_uuid', 'semantic_version', 'status', 'environment', 'description']

    def _to_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'configurationUuid': record.get('configuration_uuid', ''),
            'semanticVersion': record.get('semantic_version', '1.0.0'),
            'status': record.get('status', 'draft'),
            'environment': record.get('environment', 'development'),
            'description': record.get('description') or '',
        }

    def get_all(self, status: Optional[str] = None) -> List[Dict[str, Any]]:
        """Return all builder configurations, optionally filtered by status."""
        client = get_odoo_client()
        domain: list = []
        if status:
            domain.append(['status', '=', status])
        records = client.search_read(self.MODEL, domain, self.FIELDS, order='name asc')
        return [self._to_dto(r) for r in records]

    def get_by_id(self, config_id: int) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        records = client.read(self.MODEL, [config_id], self.FIELDS)
        if records:
            return self._to_dto(records[0])
        return None
