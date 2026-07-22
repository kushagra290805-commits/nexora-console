from fastapi import HTTPException
from typing import Dict, Any, List, Optional
from .odoo_client import get_odoo_client

class GitAdapter:
    def get_status(self, session_id: int) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'get_session_status',
                [[session_id]]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return result.get('data', {})
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def init_repo(self, session_id: int) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'init_session_repo',
                [[session_id]]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def commit(self, session_id: int, message: str, files_to_stage: Optional[List[str]] = None) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'commit_session',
                [[session_id], message, files_to_stage]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def get_history(self, session_id: int) -> List[Dict[str, Any]]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'get_session_history',
                [[session_id]]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return result.get('data', [])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def get_branches(self, session_id: int) -> List[Dict[str, Any]]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'get_session_branches',
                [[session_id]]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return result.get('data', [])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def create_branch(self, session_id: int, branch_name: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'create_session_branch',
                [[session_id], branch_name]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def checkout_branch(self, session_id: int, branch_name: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'checkout_session_branch',
                [[session_id], branch_name]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def delete_branch(self, session_id: int, branch_name: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'delete_session_branch',
                [[session_id], branch_name]
            )
            
            if result.get('status') == 'error':
                self._handle_service_error(result['error'])
                
            return {'status': 'success'}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    def restore_file(self, session_id: int, file_path: str) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            result = client.execute_kw(
                'nexora.git_service',
                'restore_session_file',
                [[session_id], file_path]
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
        if 'not found' in error_lower:
            raise HTTPException(status_code=404, detail=error_msg)
        if 'permission denied' in error_lower or 'cannot' in error_lower:
            raise HTTPException(status_code=403, detail=error_msg)
        raise HTTPException(status_code=500, detail=error_msg)
