from typing import Dict, Any
from .odoo_client import get_odoo_client
from .project_adapter import ProjectAdapter
from .session_adapter import SessionAdapter


class DashboardAdapter:
    """Aggregate adapter for dashboard data — combines project, session, and system health."""

    def get_dashboard_stats(self) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {
                'activeProjects': 0,
                'totalTemplates': 0,
                'activeSessions': 0,
                'cpuUsage': 0,
                'odooConnected': False,
            }

        try:
            # Count active projects
            active_projects = client.count('nexora.project', [['status', 'not in', ['archived', 'cancelled']]])
        except Exception:
            active_projects = 0

        try:
            # Count total templates
            fe_count = client.count('nexora.template_frontend', [])
            be_count = client.count('nexora.template_backend', [])
            total_templates = fe_count + be_count
        except Exception:
            total_templates = 0

        try:
            # Count active sessions
            active_sessions = client.count(
                'nexora.builder_session',
                [['status', 'in', ['active', 'running']]]
            )
        except Exception:
            active_sessions = 0

        try:
            # Pending reviews
            pending_reviews = client.count('nexora.project', [['status', '=', 'review']])
        except Exception:
            pending_reviews = 0

        return {
            'activeProjects': active_projects,
            'totalTemplates': total_templates,
            'activeSessions': active_sessions,
            'pendingReviews': pending_reviews,
            'cpuUsage': 0,
            'odooConnected': True,
        }

    def get_recent_activity(self, limit: int = 10) -> list:
        client = get_odoo_client()
        if not client.is_connected():
            return []
        try:
            project_adapter = ProjectAdapter()
            session_adapter = SessionAdapter()

            projects_data = project_adapter.get_all_projects()
            sessions_data = session_adapter.get_all_sessions()

            events = []
            for p in projects_data.get('data', [])[:5]:
                events.append({
                    'type': 'PROJECT_UPDATE',
                    'title': f"Project: {p['name']}",
                    'status': p.get('status', 'unknown'),
                    'timestamp': p.get('updatedAt', ''),
                })
            for s in sessions_data.get('data', [])[:5]:
                events.append({
                    'type': 'SESSION_UPDATE',
                    'title': f"Session: {s['name']}",
                    'status': s.get('status', 'unknown'),
                    'timestamp': s.get('updatedAt', ''),
                })

            # Sort by timestamp desc
            events.sort(key=lambda e: e.get('timestamp', ''), reverse=True)
            return events[:limit]
        except Exception:
            return []

    def get_system_health(self) -> Dict[str, Any]:
        client = get_odoo_client()
        odoo_ok = client.is_connected()
        return {
            'odoo': {'status': 'ok' if odoo_ok else 'error', 'message': 'Connected' if odoo_ok else 'Disconnected'},
            'database': {'status': 'ok'},
            'api': {'status': 'ok'},
        }
