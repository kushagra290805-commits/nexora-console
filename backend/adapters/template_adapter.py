import logging
from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client

logger = logging.getLogger("api")


class TemplateAdapter:
    FRONTEND_MODEL = 'nexora.template_frontend'
    BACKEND_MODEL = 'nexora.template_backend'

    FRONTEND_FIELDS = ['id', 'name', 'code', 'description', 'framework', 'create_date', 'write_date']
    BACKEND_FIELDS = ['id', 'name', 'code', 'description', 'framework', 'create_date', 'write_date']

    def _to_dto(self, record: Dict[str, Any], template_type: str) -> Dict[str, Any]:
        framework = record.get('framework', '')
        categories = [template_type.capitalize()]
        if framework:
            categories.append(framework.capitalize())

        return {
            'id': f"{template_type[0]}-{record['id']}",
            'odooId': record['id'],
            'name': record.get('name', ''),
            'description': record.get('description', '') or f"A production-ready {template_type} template using {framework or 'standard'} framework.",
            'type': template_type,
            'category': categories[0] if categories else 'General',
            'categories': categories,
            'framework': framework,
            'version': '1.0.0',
            'isOfficial': True,
            'tags': categories,
            'code': record.get('code', ''),
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
        }

    def get_all_templates(self, search: str = None) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {'data': [], 'total': 0, 'error': 'Odoo backend is disconnected'}

        frontend_domain = []
        backend_domain = []
        if search:
            frontend_domain.append(['name', 'ilike', search])
            backend_domain.append(['name', 'ilike', search])

        templates = []
        try:
            frontend_records = client.search_read(self.FRONTEND_MODEL, frontend_domain, self.FRONTEND_FIELDS)
            for r in frontend_records:
                templates.append(self._to_dto(r, 'frontend'))
        except Exception as e:
            logger.warning(f"Failed to query frontend templates: {e}")

        try:
            backend_records = client.search_read(self.BACKEND_MODEL, backend_domain, self.BACKEND_FIELDS)
            for r in backend_records:
                templates.append(self._to_dto(r, 'backend'))
        except Exception as e:
            logger.warning(f"Failed to query backend templates: {e}")

        return {'data': templates, 'total': len(templates)}

    def get_template(self, template_id: int, template_type: str) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        if not client.is_connected():
            return None
        model = self.FRONTEND_MODEL if template_type == 'frontend' else self.BACKEND_MODEL
        fields = self.FRONTEND_FIELDS if template_type == 'frontend' else self.BACKEND_FIELDS
        try:
            records = client.read(model, [template_id], fields)
            if records:
                return self._to_dto(records[0], template_type)
        except Exception as e:
            logger.warning(f"Failed to read template {template_id}: {e}")
        return None
