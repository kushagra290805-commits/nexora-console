from typing import Dict, Any
from .odoo_client import get_odoo_client
from utils.cache import dashboard_cache

class DashboardAdapter:
    """Aggregate adapter for dashboard data — combines project, session, and system health."""

    def get_dashboard_stats(self) -> Dict[str, Any]:
        cache_key = "dashboard_stats"
        cached = dashboard_cache.get(cache_key)
        if cached:
            return cached

        client = get_odoo_client()
        if not client.is_connected():
            return {
                'activeProjects': 0, 'totalTemplates': 0, 'activeSessions': 0, 'pendingReviews': 0,
                'cpuUsage': 0, 'odooConnected': False,
            }

        import concurrent.futures

        def get_active_projects():
            try: return client.count('nexora.project', [['status', 'not in', ['archived', 'cancelled']]])
            except: return 0

        def get_templates():
            try: return client.count('nexora.template_frontend', []) + client.count('nexora.template_backend', [])
            except: return 0

        def get_active_sessions():
            try: return client.count('nexora.builder_session', [['status', 'in', ['active', 'running']]])
            except: return 0

        def get_pending_reviews():
            try: return client.count('nexora.project', [['status', '=', 'review']])
            except: return 0

        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
            fut_proj = executor.submit(get_active_projects)
            fut_temp = executor.submit(get_templates)
            fut_sess = executor.submit(get_active_sessions)
            fut_rev = executor.submit(get_pending_reviews)

            active_projects = fut_proj.result()
            total_templates = fut_temp.result()
            active_sessions = fut_sess.result()
            pending_reviews = fut_rev.result()

        result = {
            'activeProjects': active_projects,
            'totalTemplates': total_templates,
            'activeSessions': active_sessions,
            'cpuUsage': None,
            'odooConnected': True,
        }
        
        dashboard_cache.set(cache_key, result)
        return result

    def get_recent_activity(self, limit: int = 10) -> list:
        cache_key = f"recent_activity_{limit}"
        cached = dashboard_cache.get(cache_key)
        if cached:
            return cached

        client = get_odoo_client()
        if not client.is_connected():
            return []
            
        import concurrent.futures
        
        def get_projects():
            try: return client.search_read('nexora.project', [], fields=['name', 'status', 'write_date'], limit=5, order='write_date desc')
            except: return []
            
        def get_sessions():
            try: return client.search_read('nexora.builder_session', [], fields=['name', 'status', 'write_date'], limit=5, order='write_date desc')
            except: return []

        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
            fut_proj = executor.submit(get_projects)
            fut_sess = executor.submit(get_sessions)
            projects = fut_proj.result()
            sessions = fut_sess.result()

        events = []
        for p in projects:
            events.append({
                'type': 'PROJECT_UPDATE',
                'title': f"Project: {p.get('name', 'Unknown')}",
                'status': p.get('status', 'unknown'),
                'timestamp': str(p.get('write_date', '')),
            })
        for s in sessions:
            events.append({
                'type': 'SESSION_UPDATE',
                'title': f"Session: {s.get('name', 'Unknown')}",
                'status': s.get('status', 'unknown'),
                'timestamp': str(s.get('write_date', '')),
            })

        events.sort(key=lambda e: e.get('timestamp', ''), reverse=True)
        result = events[:limit]
        
        dashboard_cache.set(cache_key, result)
        return result

    def get_system_health(self) -> Dict[str, Any]:
        client = get_odoo_client()
        odoo_ok = client.is_connected()
        return {
            'odoo': {'status': 'ok' if odoo_ok else 'error', 'message': 'Connected' if odoo_ok else 'Disconnected'},
            'database': {'status': 'ok'},
            'api': {'status': 'ok'},
        }
