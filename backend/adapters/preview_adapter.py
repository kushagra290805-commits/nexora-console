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
                [['builder_session_id', '=', session_id], ['runtime_type', '=', 'preview']], 
                ['id', 'status', 'health', 'endpoint']
            )
            
            preview_url = None
            preview_status = session[0].get('runtime_state', 'stopped')
            preview_health = session[0].get('runtime_health', 'unknown')

            if runtimes:
                rt = runtimes[0]
                preview_status = rt.get('status') or 'stopped'
                preview_health = rt.get('health') or 'unknown'
                if rt.get('endpoint'):
                    preview_url = rt.get('endpoint')

                runtime_ids = [r['id'] for r in runtimes]
                previews = client.search_read(
                    'nexora.preview_runtime',
                    [['runtime_id', 'in', runtime_ids]],
                    ['preview_url']
                )
                if previews and previews[0].get('preview_url'):
                    preview_url = previews[0]['preview_url']

            # Retained endpoint metadata is not evidence of a live process.
            if preview_status != 'running':
                preview_url = None
                if preview_status == 'stopped':
                    preview_health = 'unknown'

            return {
                'previewUrl': preview_url,
                'status': preview_status,
                'health': preview_health
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
