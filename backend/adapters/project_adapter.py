from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client


class ProjectAdapter:
    MODEL = 'nexora.project'
    FIELDS = ['id', 'name', 'status', 'partner_id', 'create_date', 'write_date', 'description']
    DETAIL_FIELDS = ['id', 'name', 'status', 'partner_id', 'create_date', 'write_date', 'description', 'request_ids']

    def _to_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        partner = record.get('partner_id')
        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'description': record.get('description', ''),
            'status': record.get('status', 'draft'),
            'client': partner[1] if isinstance(partner, (list, tuple)) and len(partner) > 1 else 'N/A',
            'clientId': partner[0] if isinstance(partner, (list, tuple)) else None,
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
        }

    def get_all_projects(self, search: str = None, status: str = None) -> Dict[str, Any]:
        client = get_odoo_client()
        domain = []
        if search:
            domain.append(['name', 'ilike', search])
        if status:
            domain.append(['status', '=', status])
        records = client.search_read(self.MODEL, domain, self.FIELDS, order='create_date desc')
        total = client.count(self.MODEL, domain)
        return {'data': [self._to_dto(r) for r in records], 'total': total}

    def get_project(self, project_id: int) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        records = client.read(self.MODEL, [project_id], self.DETAIL_FIELDS)
        if records:
            return self._to_dto(records[0])
        return None

    def create_project(self, data: Dict[str, Any]) -> Dict[str, Any]:
        client = get_odoo_client()
        vals = {
            'name': data.get('name', 'New Project'),
            'description': data.get('description', ''),
        }
        if data.get('status'):
            vals['status'] = data['status']
        new_id = client.create(self.MODEL, vals)
        return self.get_project(new_id)

    def update_project(self, project_id: int, data: Dict[str, Any]) -> bool:
        client = get_odoo_client()
        vals = {}
        for key in ['name', 'description', 'status']:
            if key in data:
                vals[key] = data[key]
        return client.write(self.MODEL, [project_id], vals)

    def delete_project(self, project_id: int) -> bool:
        client = get_odoo_client()
        return client.unlink(self.MODEL, [project_id])
