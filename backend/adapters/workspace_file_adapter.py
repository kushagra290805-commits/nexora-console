from fastapi import HTTPException
from typing import Dict, Any
from .odoo_client import get_odoo_client

class WorkspaceFileAdapter:
    def get_file_tree(self, session_id: int) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.workspace_file_service',
                'get_file_tree',
                [[session_id]]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return result.get('data', [])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def get_file_content(self, session_id: int, file_path: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.workspace_file_service',
                'get_file_content',
                [[session_id], file_path]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return result.get('data', {})
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def save_file(self, session_id: int, file_path: str, content: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.workspace_file_service',
                'save_file',
                [[session_id], file_path, content]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def create_node(self, session_id: int, node_path: str, is_folder: bool) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            method = 'create_folder' if is_folder else 'create_file'
            result = client.execute_kw(
                'nexora.workspace_file_service',
                method,
                [[session_id], node_path]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def delete_node(self, session_id: int, node_path: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.workspace_file_service',
                'delete_node',
                [[session_id], node_path]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def rename_node(self, session_id: int, old_path: str, new_path: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.workspace_file_service',
                'rename_node',
                [[session_id], old_path, new_path]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def _handle_service_error(self, error_msg: str):
        error_lower = error_msg.lower()
        if 'not ready' in error_lower or 'missing' in error_lower:
            raise HTTPException(status_code=501, detail=error_msg)
        if 'not found' in error_lower:
            raise HTTPException(status_code=404, detail=error_msg)
        if 'permission denied' in error_lower or 'cannot' in error_lower:
            raise HTTPException(status_code=403, detail=error_msg)
        if 'exceeds' in error_lower or 'unsupported' in error_lower or 'exists' in error_lower:
            raise HTTPException(status_code=400, detail=error_msg)
        raise HTTPException(status_code=500, detail=error_msg)
