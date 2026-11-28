from typing import List, Dict, Any, Optional
from .odoo_client import get_odoo_client


class ProjectAdapter:
    MODEL = 'nexora.project'
    FIELDS = ['id', 'name', 'status', 'partner_id', 'create_date', 'write_date']
    DETAIL_FIELDS = ['id', 'name', 'status', 'partner_id', 'create_date', 'write_date']

    def _to_dto(self, record: Dict[str, Any]) -> Dict[str, Any]:
        partner = record.get('partner_id')
        return {
            'id': str(record['id']),
            'name': record.get('name', ''),
            'description': '',
            'status': record.get('status', 'draft'),
            'client': partner[1] if isinstance(partner, (list, tuple)) and len(partner) > 1 else 'N/A',
            'clientId': partner[0] if isinstance(partner, (list, tuple)) else None,
            'createdAt': str(record.get('create_date', '')),
            'updatedAt': str(record.get('write_date', '')),
        }

    def _apply_role_domain(self, domain: List[Any], current_user: Dict[str, Any]) -> List[Any]:
        role = current_user.get('role', 'none')
        uid = current_user.get('uid')
        if role in ('super_admin', 'admin'):
            return domain
        elif role == 'developer':
            client = get_odoo_client()
            assigned_project_ids = client.call('nexora.project', 'get_assigned_project_ids', [uid])
            domain.append(['id', 'in', assigned_project_ids])
            return domain
        elif role == 'viewer':
            # CLIENT AUTHORIZATION CONTRACT NOT YET IMPLEMENTED
            # We do not invent a partner_id relationship if the Console JWT doesn't support it.
            domain.append(['id', '=', 0])
            return domain
        else:
            domain.append(['id', '=', 0])
            return domain

    def get_all_projects(self, search: str = None, status: str = None, current_user: Dict[str, Any] = None) -> Dict[str, Any]:
        client = get_odoo_client()
        domain = []
        if search:
            domain.append(['name', 'ilike', search])
        if status:
            domain.append(['status', '=', status])
        if current_user:
            domain = self._apply_role_domain(domain, current_user)
        records = client.search_read(self.MODEL, domain, self.FIELDS, order='create_date desc')
        total = client.count(self.MODEL, domain)
        return {'data': [self._to_dto(r) for r in records], 'total': total}

    def get_project(self, project_id: int, current_user: Dict[str, Any] = None) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        domain = [['id', '=', project_id]]
        if current_user:
            domain = self._apply_role_domain(domain, current_user)
        records = client.search_read(self.MODEL, domain, self.DETAIL_FIELDS)
        if records:
            return self._to_dto(records[0])
        return None

    def create_project(self, data: Dict[str, Any], user_id: int) -> Dict[str, Any]:
        client = get_odoo_client()
        
        # Existing Odoo business owner commits the complete bundle atomically.
        result = client.call(self.MODEL, 'create_with_request', [data, user_id])
        return self.get_project(result['project_id'])

    def update_project(self, project_id: int, data: Dict[str, Any]) -> bool:
        client = get_odoo_client()
        vals = {}
        for key in ['name', 'status']:
            if key in data:
                vals[key] = data[key]
        return client.write(self.MODEL, [project_id], vals)

    def delete_project(self, project_id: int) -> bool:
        client = get_odoo_client()
        return client.unlink(self.MODEL, [project_id])

    def verify_project_access(self, project_id: int, user_id: int, role: Optional[str] = None) -> bool:
        if role in ('super_admin', 'admin'):
            return True
        if role == 'developer':
            client = get_odoo_client()
            try:
                return client.call(self.MODEL, 'check_developer_access', [project_id, user_id])
            except Exception:
                return False
        return False
