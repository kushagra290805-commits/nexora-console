from fastapi import HTTPException
from typing import Dict, Any
from .odoo_client import get_odoo_client

class PreviewAdapter:
    def get_preview_status(self, session_id: int) -> Dict[str, Any]:
        try:
            client = get_odoo_client()
            session = client.read('nexora.builder_session', [session_id], ['runtime_state', 'runtime_health'])
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            
            # Find associated preview runtime via runtime_id
            # Wait, preview_runtime links to runtime_id which links to builder_session_id
            runtimes = client.search_read(
                'nexora.runtime', 
                [['builder_session_id', '=', session_id]], 
                ['id']
            )
            
            preview_url = None
            if runtimes:
                runtime_ids = [r['id'] for r in runtimes]
                previews = client.search_read(
                    'nexora.preview_runtime',
                    [['runtime_id', 'in', runtime_ids]],
                    ['preview_url']
                )
                if previews and previews[0].get('preview_url'):
                    preview_url = previews[0]['preview_url']

            return {
                'previewUrl': preview_url,
                'status': session[0].get('runtime_state', 'stopped'),
                'health': session[0].get('runtime_health', 'unknown')
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
