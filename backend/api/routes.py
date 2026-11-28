from fastapi import Request, APIRouter, HTTPException, Query, Depends, Body
from typing import Optional, Dict, Any, Literal
from pydantic import BaseModel
from adapters.project_adapter import ProjectAdapter
from adapters.session_adapter import SessionAdapter
from adapters.template_adapter import TemplateAdapter
from adapters.provider_adapter import ProviderAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter
from adapters.aicredits_management_client import aicredits_management_client
from adapters.dashboard_adapter import DashboardAdapter
from adapters.builder_configuration_adapter import BuilderConfigurationAdapter
from adapters.workspace_file_adapter import WorkspaceFileAdapter
from adapters.preview_adapter import PreviewAdapter
from adapters.git_adapter import GitAdapter
from adapters.assistant_adapter import AssistantAdapter
from adapters.planner_adapter import PlannerAdapter
from adapters.execution_adapter import ExecutionAdapter
from adapters.client_environment_adapter import ClientEnvironmentAdapter
from adapters.odoo_client import get_odoo_client
from security import human_save_session, console_review_fixture
from security.auth import (
    get_current_user,
    create_access_token,
    require_console_staff,
    require_provider_admin,
    require_client_user,
    STAFF_ROLES,
)
from api.ws import get_manager
import asyncio

# Phase 47.31 (ADR-0082): two routers define the canonical boundary's
# authentication posture, using the EXISTING JWT mechanism
# (security.auth.get_current_user — password verification still delegates
# to Odoo):
#   * public_router — login + health (unauthenticated probes)
#   * router — everything else; main.py mounts it with the
#     get_current_user dependency so EVERY route requires a valid JWT.
public_router = APIRouter()
router = APIRouter()

# ─── Instantiate adapters ───────────────────────────────────────────────
project_adapter = ProjectAdapter()
session_adapter = SessionAdapter()
template_adapter = TemplateAdapter()
provider_adapter = ProviderAdapter()
ai_adapter = AIOperationsAdapter()
dashboard_adapter = DashboardAdapter()
builder_config_adapter = BuilderConfigurationAdapter()
workspace_file_adapter = WorkspaceFileAdapter()
preview_adapter = PreviewAdapter()
git_adapter = GitAdapter()
client_env_adapter = ClientEnvironmentAdapter()

def _emit_event(scope: str, resource_id: int, event_type: str, payload: dict = None):
    """Helper to emit an event to authorized websocket subscribers."""
    import builtins
    import asyncio
    msg = {
        'type': event_type,
        'payload': payload or {'id': resource_id}
    }
    # Fire and forget in the background
    if hasattr(builtins, '_fastapi_loop'):
        asyncio.run_coroutine_threadsafe(get_manager().broadcast_to_subscribers(scope, resource_id, msg), builtins._fastapi_loop)

# ─── Auth ───────────────────────────────────────────────────────────────

@public_router.post("/auth/login")
def login(data: dict = Body(...)):
    username = data.get("username", "")
    password = data.get("password", "")
    if not username or not password:
        raise HTTPException(status_code=422, detail="username and password are required")

    # Authenticate the user credentials directly against Odoo
    import xmlrpc.client as _xmlrpc
    from config.settings import settings
    try:
        common = _xmlrpc.ServerProxy(f'{settings.ODOO_URL}/xmlrpc/2/common')
        uid = common.authenticate(settings.ODOO_DB, username, password, {})
        if not uid:
            raise HTTPException(status_code=401, detail="Invalid username or password")
            
        models = _xmlrpc.ServerProxy(f'{settings.ODOO_URL}/xmlrpc/2/object')
        role = models.execute_kw(settings.ODOO_DB, uid, password, 'res.users', 'get_nexora_role', [uid])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Odoo authentication failed: {str(e)}")

    from uuid import uuid4
    token_claims = {"sub": username, "uid": uid, "role": role, "jti": uuid4().hex}
    response_data = {"token_type": "bearer", "username": username, "role": role}

    if role == 'client':
        partner_id = None
        try:
            user_data = models.execute_kw(
                settings.ODOO_DB, uid, password, 'res.users', 'read', [[uid], ['partner_id']]
            )
            if user_data and isinstance(user_data, list) and isinstance(user_data[0], dict):
                pid = user_data[0].get('partner_id')
                if isinstance(pid, (list, tuple)) and len(pid) > 0 and isinstance(pid[0], int) and not isinstance(pid[0], bool) and pid[0] > 0:
                    partner_id = pid[0]
                elif isinstance(pid, int) and not isinstance(pid, bool) and pid > 0:
                    partner_id = pid
        except Exception as e:
            import logging
            logging.getLogger("api").warning("Could not resolve client partner_id: %s", e)

        if partner_id:
            token_claims["partner_id"] = partner_id
            response_data["partner_id"] = partner_id

    if role in STAFF_ROLES and human_save_session.enabled(uid):
        token_claims["human_save_ref"] = human_save_session.bind(
            settings.ODOO_URL, settings.ODOO_DB, username, password, uid
        )
    token = create_access_token(token_claims)
    response_data["access_token"] = token
    return response_data

@router.post("/auth/logout")
def logout(current_user: dict = Depends(get_current_user)):
    # Toggle-off must not prevent revoking a prior protected session.
    human_save_session.revoke(current_user)
    return {"status": "signed_out"}


@router.get("/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user


# ─── Health ─────────────────────────────────────────────────────────────

@public_router.get("/health")
def health():
    from utils.cache import dashboard_cache
    client = get_odoo_client()
    
    return {
        "api": "ok",
        "odoo": "connected" if client.is_connected() else "disconnected",
        "xmlrpc_latency_ms": getattr(client, "latency_ms", 0.0),
        "cache": dashboard_cache.get_stats(),
        "version": "1.0.0",
    }

@router.get("/dashboard/health", dependencies=[Depends(require_console_staff)])
def system_health():
    return dashboard_adapter.get_system_health()

@router.get("/config/odoo-settings-url", dependencies=[Depends(require_console_staff)])
def get_odoo_settings_url():
    from config.settings import settings
    # The action ID 32 is standard but might vary. We will just link to res.config.settings generally
    return {"url": f"{settings.ODOO_URL}/web#action=32&model=res.config.settings&view_type=form"}

# ─── Dashboard ──────────────────────────────────────────────────────────

@router.get("/dashboard", dependencies=[Depends(require_console_staff)])
def get_dashboard():
    stats = dashboard_adapter.get_dashboard_stats()
    activity = dashboard_adapter.get_recent_activity()
    return {"stats": stats, "recentActivity": activity}

def _require_session_access(session_id: int, current_user: dict):
    if not session_adapter.verify_session_access(session_id, current_user.get('uid'), current_user.get('role')):
        raise HTTPException(status_code=403, detail="Forbidden")

def _require_project_access(project_id: int, current_user: dict):
    if not project_adapter.verify_project_access(project_id, current_user.get('uid'), current_user.get('role')):
        raise HTTPException(status_code=403, detail="Forbidden")

# ─── Projects ───────────────────────────────────────────────────────────

@router.get("/projects")
def get_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user: dict = Depends(require_console_staff),
):
    try:
        return project_adapter.get_all_projects(search=search, status=status, current_user=current_user)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/projects/{project_id}")
def get_project(project_id: int, current_user: dict = Depends(require_console_staff)):
    try:
        project = project_adapter.get_project(project_id, current_user=current_user)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        return project
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/projects")
def create_project(data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    try:
        return project_adapter.create_project(data, current_user.get('uid'))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.patch("/projects/{project_id}")
def update_project(project_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_project_access(project_id, current_user)
    try:
        project_adapter.update_project(project_id, data)
        return project_adapter.get_project(project_id, current_user=current_user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/projects/{project_id}")
def delete_project(project_id: int, current_user: dict = Depends(require_console_staff)):
    _require_project_access(project_id, current_user)
    try:
        project_adapter.delete_project(project_id)
        return {"status": "success"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ─── Templates ──────────────────────────────────────────────────────────

@router.get("/templates", dependencies=[Depends(require_console_staff)])
def get_templates(search: Optional[str] = Query(None)):
    try:
        return template_adapter.get_all_templates(search=search)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/templates/{template_type}/{template_id}", dependencies=[Depends(require_console_staff)])
def get_template(template_type: str, template_id: int):
    template = template_adapter.get_template(template_id, template_type)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

# ─── Builder Configurations ────────────────────────────────────────────

@router.get("/builder-configurations", dependencies=[Depends(require_console_staff)])
def list_builder_configurations(status: Optional[str] = Query(None)):
    """Return available builder configurations for selection during session creation."""
    try:
        return {"data": builder_config_adapter.get_all(status=status)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/builder-configurations/{config_id}", dependencies=[Depends(require_console_staff)])
def get_builder_configuration(config_id: int):
    cfg = builder_config_adapter.get_by_id(config_id)
    if not cfg:
        raise HTTPException(status_code=404, detail="Builder Configuration not found")
    return cfg

# ─── Sessions ───────────────────────────────────────────────────────────

@router.post("/sessions")
def create_session(data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    # Validate and resolve project association:
    # 1. A purely numeric projectId designates a nexora.project ID: it must exist and be
    #    accessible to current_user under the role domain; otherwise 404 is returned.
    # 2. If a non-numeric string matches an existing nexora.project name in the system,
    #    the caller must have access to that project; otherwise 403 is returned to prevent
    #    unauthorized association with private projects.
    # 3. Validated project IDs resolve to the canonical project name in data['projectId'].
    project_ref = str(data.get('projectId') or '').strip()
    validated_project_id = None
    if project_ref:
        if project_ref.isdigit():
            try:
                project = project_adapter.get_project(int(project_ref), current_user=current_user)
            except HTTPException:
                raise
            except Exception:
                raise HTTPException(status_code=500, detail="Unable to verify project access")
            if not project:
                raise HTTPException(status_code=404, detail="Project not found or you do not have access to it")
            validated_project_id = int(project_ref)
            # Unambiguously store the canonical project name
            data['projectId'] = project.get('name') or project_ref
        else:
            try:
                client = get_odoo_client()
                matching = client.search_read('nexora.project', [['name', '=', project_ref]], ['id', 'name'])
            except Exception:
                matching = []
            if matching:
                has_access = any(
                    project_adapter.verify_project_access(p['id'], current_user.get('uid'), current_user.get('role'))
                    for p in matching
                )
                if not has_access:
                    raise HTTPException(status_code=403, detail="Project not found or you do not have access to it")
    try:
        return session_adapter.create_session(data, current_user=current_user, validated_project_id=validated_project_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sessions")
def get_sessions(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user: dict = Depends(require_console_staff),
):
    try:
        return session_adapter.get_all_sessions(search=search, status=status, current_user=current_user)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sessions/{session_id}")
def get_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    s = session_adapter.get_session(session_id)
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return s

@router.get("/sessions/{session_id}/events")
def get_session_events(
    session_id: int, since_id: int = Query(0), limit: int = Query(100),
    order: Literal['asc', 'desc'] = Query('asc'),
    before_id: Optional[int] = Query(None, ge=1),
    current_user: dict = Depends(require_console_staff),
):
    """Phase 47.31 (ADR-0082): the Console's runtime-event feed.

    A thin read-only projection over the EXISTING canonical event storage
    (nexora.runtime_event — the same timeline the session form and the
    pipeline subscribers write to). Generation/pipeline remains the event
    PRODUCER; the API is only the delivery boundary. No new event
    subsystem, no aggregation logic.
    """
    _require_session_access(session_id, current_user)
    if limit < 1:
        limit = 1
    if limit > 500:
        limit = 500
    client = get_odoo_client()
    domain = [['builder_session_id', '=', session_id], ['id', '>', since_id]]
    if before_id is not None:
        domain.append(['id', '<', before_id])
    try:
        records = client.search_read(
            'nexora.runtime_event',
            domain,
            ['id', 'runtime_type', 'event_type', 'message', 'timestamp'],
            limit=limit + 1,
            order=f'id {order}',
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    from utils.runtime_events import event_observation
    events = [{
        'id': r['id'],
        'runtime_type': r.get('runtime_type', ''),
        'event_type': r.get('event_type', ''),
        'message': event_observation(r)[0],
        'metadata': event_observation(r)[1],
        'timestamp': str(r.get('timestamp') or ''),
    } for r in records[:limit]]
    has_more = len(records) > limit
    cursor = events[-1]['id'] if events and has_more else None
    return {'events': events, 'pagination': {
        'order': order, 'has_more': has_more,
        'next_before_id': cursor if order == 'desc' else None,
        'next_since_id': cursor if order == 'asc' else None,
    }}

@router.get("/sessions/{session_id}/composition")
def get_session_composition(session_id: int, current_user: dict = Depends(require_console_staff)):
    """Phase 52A: Proxy canonical composition retrieval from Odoo."""
    _require_session_access(session_id, current_user)
    try:
        return session_adapter.get_composition(session_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/composition/mutate")
def mutate_session_composition(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    """Phase 52A: Proxy canonical composition mutation to Odoo."""
    _require_session_access(session_id, current_user)
    instance_id = data.get('instance_id')
    property_name = data.get('property')
    property_value = data.get('value')
    if not instance_id or not property_name:
        raise HTTPException(status_code=422, detail="instance_id and property are required")
    try:
        return session_adapter.mutate_composition(session_id, instance_id, property_name, property_value)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/composition/undo")
def undo_session_composition(session_id: int, current_user: dict = Depends(require_console_staff)):
    """Phase 52A: Proxy canonical composition undo to Odoo."""
    _require_session_access(session_id, current_user)
    try:
        return session_adapter.undo_composition(session_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/composition/redo")
def redo_session_composition(session_id: int, current_user: dict = Depends(require_console_staff)):
    """Phase 52A: Proxy canonical composition redo to Odoo."""
    _require_session_access(session_id, current_user)
    try:
        return session_adapter.redo_composition(session_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sessions/{session_id}/files")
def get_session_files(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return workspace_file_adapter.get_file_tree(session_id)

@router.get("/sessions/{session_id}/files/content")
def get_session_file_content(session_id: int, path: str = Query(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return workspace_file_adapter.get_file_content(session_id, path)

@router.put("/sessions/{session_id}/files/content")
def update_session_file_content(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    path = data.get('path')
    content = data.get('content', '')
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    if human_save_session.enabled(current_user.get('uid')):
        from config.settings import settings
        return human_save_session.save(settings.ODOO_URL, current_user, session_id, path, content)
    return workspace_file_adapter.save_file(session_id, path, content)


@router.get("/sessions/{session_id}/review-fixture")
def get_console_review_fixture(session_id: int, current_user: dict = Depends(require_console_staff)):
    if not console_review_fixture.enabled(current_user.get('uid'),session_id):
        raise HTTPException(404,'Review fixture not enabled')
    _require_session_access(session_id,current_user)
    from config.settings import settings
    return console_review_fixture.status(settings.ODOO_URL,current_user,session_id)

@router.post("/sessions/{session_id}/review-fixture")
def save_console_review_fixture(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    if not console_review_fixture.enabled(current_user.get('uid'),session_id):
        raise HTTPException(404,'Review fixture not enabled')
    _require_session_access(session_id,current_user)
    from config.settings import settings
    return console_review_fixture.save(settings.ODOO_URL,current_user,session_id,data.get('copy'),data.get('expected_head'))


@router.post("/sessions/{session_id}/files")
def create_session_node(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    path = data.get('path')
    is_folder = data.get('is_folder', False)
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return workspace_file_adapter.create_node(session_id, path, is_folder)

@router.patch("/sessions/{session_id}/files")
def rename_session_node(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    old_path = data.get('old_path')
    new_path = data.get('new_path')
    if not old_path or not new_path:
        raise HTTPException(status_code=400, detail="old_path and new_path are required")
    return workspace_file_adapter.rename_node(session_id, old_path, new_path)

class GitRestoreRequest(BaseModel):
    path: str

class AssistantExecuteRequest(BaseModel):
    intent: str
    prompt: str
    context: Optional[Dict[str, Any]] = None

class AssistantApproveRequest(BaseModel):
    file_path: str
    content: str

class PlannerStartRequest(BaseModel):
    requirements: Dict[str, Any]

@router.delete("/sessions/{session_id}/files")
def delete_session_node(session_id: int, path: str = Query(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return workspace_file_adapter.delete_node(session_id, path)

# ─── Git Integration ──────────────────────────────────────────────────

@router.get("/sessions/{session_id}/git/status")
def get_git_status(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return git_adapter.get_status(session_id)

@router.post("/sessions/{session_id}/git/init")
def init_git_repo(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return git_adapter.init_repo(session_id)

@router.post("/sessions/{session_id}/git/commit")
def git_commit(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    message = data.get('message')
    if not message:
        raise HTTPException(status_code=400, detail="Commit message is required")
    files_to_stage = data.get('files_to_stage', None)
    return git_adapter.commit(session_id, message, files_to_stage)

@router.get("/sessions/{session_id}/git/history")
def get_git_history(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return git_adapter.get_history(session_id)

@router.get("/sessions/{session_id}/git/branches")
def get_git_branches(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return git_adapter.get_branches(session_id)

@router.post("/sessions/{session_id}/git/branches")
def create_git_branch(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    branch_name = data.get('name')
    if not branch_name:
        raise HTTPException(status_code=400, detail="Branch name is required")
    return git_adapter.create_branch(session_id, branch_name)

@router.delete("/sessions/{session_id}/git/branches/{branch_name}")
def delete_git_branch(session_id: int, branch_name: str, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return git_adapter.delete_branch(session_id, branch_name)

@router.post("/sessions/{session_id}/git/checkout")
def checkout_git_branch(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    branch_name = data.get('name')
    if not branch_name:
        raise HTTPException(status_code=400, detail="Branch name is required")
    return git_adapter.checkout_branch(session_id, branch_name)

@router.post("/sessions/{session_id}/git/restore")
def restore_git_file(session_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    path = data.get('path')
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return git_adapter.restore_file(session_id, path)

# ─── Assistant Integration ──────────────────────────────────────────────

assistant_adapter = AssistantAdapter()

@router.post("/sessions/{session_id}/assistant/execute")
def assistant_execute(session_id: int, request: AssistantExecuteRequest, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return assistant_adapter.execute(session_id, request.intent, request.prompt, request.context)

@router.post("/sessions/{session_id}/assistant/approve")
def assistant_approve(session_id: int, request: AssistantApproveRequest, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return assistant_adapter.approve_patch(session_id, request.file_path, request.content)

# ─── Planner Integration ────────────────────────────────────────────────

planner_adapter = PlannerAdapter()

@router.post("/sessions/{session_id}/planner/start")
def start_planner(session_id: int, request: PlannerStartRequest, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return planner_adapter.start_planning(session_id, request.requirements)

@router.get("/sessions/{session_id}/planner/status")
def get_planner_status(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return planner_adapter.get_plan_status(session_id)

# ─── Execution Engine Integration ───────────────────────────────────────

execution_adapter = ExecutionAdapter()

@router.post("/sessions/{session_id}/execution/start")
def start_execution(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return execution_adapter.start_execution(session_id)

@router.get("/sessions/{session_id}/preview")
def get_session_preview(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    return preview_adapter.get_preview_status(session_id)

# NOTE (Phase 47.31): a second, duplicate POST /sessions registration that
# used to live here was removed. FastAPI matches the FIRST registered
# route, so the duplicate was dead code; the live registration above
# (GET /sessions block) delegates to the same canonical owner
# (SessionAdapter.create_session -> nexora.builder_session_service).


@router.post("/sessions/{session_id}/resume")
def resume_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    try:
        session_adapter.action_start(session_id)
        _emit_event('session', session_id, 'SESSION_UPDATED')
        return {"status": "success", "action": "resume"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/pause")
def pause_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    try:
        result = session_adapter.action_stop(session_id)
        _emit_event('session', session_id, 'SESSION_UPDATED')
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/terminate")
def terminate_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    try:
        result = session_adapter.action_terminate(session_id)
        _emit_event('session', session_id, 'SESSION_UPDATED')
        status = ('success' if result['cancelled'] is True and result['cleanup'] in ('completed', 'not_required')
                  else 'partial' if result['cancelled'] is True and result['cleanup'] == 'failed'
                  else 'unverified')
        return {"status": status, "action": "terminate", **result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/restart")
def restart_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    try:
        session_adapter.action_restart(session_id)
        _emit_event('session', session_id, 'SESSION_UPDATED')
        return {"status": "success", "action": "restart"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/sessions/{session_id}")
def delete_session(session_id: int, current_user: dict = Depends(require_console_staff)):
    _require_session_access(session_id, current_user)
    try:
        session_adapter.delete_session(session_id)
        _emit_event('session', session_id, 'SESSION_DELETED')
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ─── Providers ──────────────────────────────────────────────────────────

def _provider_error(exc):
    if isinstance(exc, ValueError):
        raise HTTPException(status_code=400, detail=str(exc))
    raise HTTPException(status_code=503, detail='Provider configuration unavailable. Check Odoo service permissions, schema and encryption configuration.')


@router.get("/providers", dependencies=[Depends(require_console_staff)])
def list_providers():
    try:
        return provider_adapter.get_all_providers()
    except Exception as exc:
        _provider_error(exc)


@router.get("/providers/audit/recent", dependencies=[Depends(require_provider_admin)])
def provider_audit():
    from services.provider_configuration_service import provider_configuration_service
    try:
        return provider_configuration_service.get_audit()
    except Exception as exc:
        _provider_error(exc)


@router.get("/providers/{provider_id}", dependencies=[Depends(require_console_staff)])
def get_provider(provider_id: str):
    try:
        return provider_adapter.get_provider(provider_id)
    except Exception as exc:
        _provider_error(exc)


@router.put("/providers/{provider_id}")
async def save_provider(provider_id: str, request: Request, actor: dict = Depends(require_provider_admin)):
    try:
        data = await request.json()
    except ValueError:
        raise HTTPException(status_code=400, detail='Invalid configuration payload')
    if not isinstance(data, dict):
        raise HTTPException(status_code=400, detail='Invalid configuration payload')
    from services.provider_configuration_service import provider_configuration_service
    allowed = {'api_key', 'management_key', 'clear_api_key', 'clear_management_key', 'is_active',
               'base_url', 'default_model', 'executor_model', 'supervisor_model'}
    if set(data) - allowed:
        raise HTTPException(status_code=400, detail='Unsupported configuration field')
    for key, value in data.items():
        if key.startswith('clear_') or key == 'is_active':
            valid = isinstance(value, bool)
        else:
            valid = isinstance(value, str) and len(value) <= 4096 and not any(ord(c) < 32 for c in value)
        if not valid:
            raise HTTPException(status_code=400, detail='Invalid configuration value')
    management = data.get('management_key', '').strip()
    if management and (provider_id != 'ai_credits' or not management.startswith('akm-')):
        raise HTTPException(status_code=400, detail='AICredits management credential must start with akm-')
    try:
        provider_configuration_service.save_provider_config(provider_id, data, actor)
        aicredits_management_client.invalidate_cache()
        return provider_adapter.get_provider(provider_id)
    except Exception as exc:
        _provider_error(exc)


@router.post("/providers/{provider_id}/test")
def test_provider(provider_id: str, actor: dict = Depends(require_provider_admin)):
    from services.provider_configuration_service import provider_configuration_service
    try:
        result = provider_adapter.test_connection(provider_id)
        provider_configuration_service.record_check(provider_id, result, actor)
        return result
    except Exception as exc:
        _provider_error(exc)

@router.get("/ai/jobs/running", dependencies=[Depends(require_console_staff)])
def get_running_jobs():
    return {"data": ai_adapter.get_running_jobs()}

@router.get("/ai/jobs/failed", dependencies=[Depends(require_console_staff)])
def get_failed_jobs(limit: int = Query(20)):
    return {"data": ai_adapter.get_failed_jobs(limit=limit)}

@router.get("/ai/queue", dependencies=[Depends(require_console_staff)])
def get_queue():
    return {"data": ai_adapter.get_queue()}

@router.get("/ai/metrics/dashboard", dependencies=[Depends(require_console_staff)])
def get_ai_dashboard_metrics(days: int = Query(7)):
    return {"data": ai_adapter.get_dashboard_metrics(days=days)}

@router.get("/ai/metrics/executions", dependencies=[Depends(require_console_staff)])
def get_ai_executions(limit: int = Query(50), offset: int = Query(0)):
    return ai_adapter.get_executions(limit=limit, offset=offset)

@router.get("/ai/tokens", dependencies=[Depends(require_console_staff)])
def get_token_usage(hours: int = Query(24)):
    return ai_adapter.get_token_usage(hours=hours)

@router.get("/ai/models/stats", dependencies=[Depends(require_console_staff)])
def get_model_stats():
    return {"data": ai_adapter.get_model_stats()}

@router.post("/ai/jobs/{job_id}/retry", dependencies=[Depends(require_console_staff)])
def retry_job(job_id: int):
    success = ai_adapter.retry_job(job_id)
    if success:
        return {"status": "success"}
    raise HTTPException(status_code=500, detail="Retry failed")

# ─── AICredits Management API (Read-Only Control Plane) ───────────────

@router.get("/ai/aicredits/wallet", dependencies=[Depends(require_provider_admin)])
def get_aicredits_wallet(force_refresh: bool = Query(False)):
    """Fetch authoritative AICredits wallet balance in INR (scope: wallet:read)."""
    return {"data": aicredits_management_client.get_wallet(force_refresh=force_refresh)}

@router.get("/ai/aicredits/usage", dependencies=[Depends(require_provider_admin)])
def get_aicredits_usage(
    limit: int = Query(50),
    offset: int = Query(0),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    model: Optional[str] = Query(None)
):
    """Fetch paginated, billed request logs from AICredits (scope: usage:read)."""
    return {"data": aicredits_management_client.get_usage_logs(
        limit=limit,
        offset=offset,
        start_date=start_date,
        end_date=end_date,
        model=model
    )}

@router.get("/ai/aicredits/stats", dependencies=[Depends(require_provider_admin)])
def get_aicredits_stats(days: int = Query(7), force_refresh: bool = Query(False)):
    """Fetch account-level billed totals & token usage (scope: usage:read)."""
    return {"data": aicredits_management_client.get_usage_statistics(days=days, force_refresh=force_refresh)}

@router.get("/ai/aicredits/daily", dependencies=[Depends(require_provider_admin)])
def get_aicredits_daily(days: int = Query(30), force_refresh: bool = Query(False)):
    """Fetch daily billed expenditure and token consumption (scope: usage:read)."""
    return {"data": aicredits_management_client.get_daily_spending(days=days, force_refresh=force_refresh)}

@router.get("/ai/aicredits/models", dependencies=[Depends(require_provider_admin)])
def get_aicredits_model_costs(days: int = Query(7), force_refresh: bool = Query(False)):
    """Fetch model-level billed cost breakdown (scope: usage:read)."""
    return {"data": aicredits_management_client.get_model_costs(days=days, force_refresh=force_refresh)}

@router.get("/ai/aicredits/requests/{request_id}", dependencies=[Depends(require_provider_admin)])
def get_aicredits_request_details(request_id: str):
    """Fetch granular details for a specific billed request (scope: usage:read)."""
    return {"data": aicredits_management_client.get_request_details(request_id)}

@router.get("/ai/aicredits/transactions", dependencies=[Depends(require_provider_admin)])
def get_aicredits_transactions(limit: int = Query(20), offset: int = Query(0), force_refresh: bool = Query(False)):
    """Fetch top-up and billing transactions history (scope: transactions:read)."""
    return {"data": aicredits_management_client.get_transactions(limit=limit, offset=offset, force_refresh=force_refresh)}

@router.get("/ai/aicredits/reconciliation", dependencies=[Depends(require_provider_admin)])
def get_aicredits_reconciliation(days: int = Query(7)):
    """Reconcile local Nexora execution records with authoritative AICredits billed logs."""
    return {"data": aicredits_management_client.reconcile_usage(days=days)}

from fastapi import BackgroundTasks

def _execute_job_in_background(job_id: int):
    client = get_odoo_client()
    try:
        client.call('nexora.generation_job', 'action_start_generation', [[job_id]])
    except Exception as e:
        print(f"Background execution failed for job {job_id}: {e}")

@router.post("/ai/jobs/{job_id}/start", dependencies=[Depends(require_console_staff)])
def start_job(job_id: int, background_tasks: BackgroundTasks):
    background_tasks.add_task(_execute_job_in_background, job_id)
    return {"status": "success"}

# ─── Client Environments — Phase 47.38B (safe projections only) ──────────
# All routes require Console JWT (mounted via main.py). No client bearer,
# no db_name/method/model/SQL selectors, no credential material.

@router.get("/projects/{project_id}/environments")
def list_client_environments(project_id: int, current_user: dict = Depends(require_console_staff)):
    """List safe client-environment metadata for a project."""
    return client_env_adapter.list_for_project(project_id, current_user.get('uid'))


@router.get("/projects/{project_id}/lead-environment", dependencies=[Depends(require_provider_admin)])
def get_project_lead_environment(project_id: int, current_user: dict = Depends(require_provider_admin)):
    return client_env_adapter.get_lead_binding(project_id, current_user)


@router.put("/projects/{project_id}/lead-environment", dependencies=[Depends(require_provider_admin)])
def bind_project_lead_environment(project_id: int, data: dict = Body(...), current_user: dict = Depends(require_provider_admin)):
    env_id = data.get('environmentId')
    if type(env_id) is not int or env_id <= 0:
        raise HTTPException(status_code=422, detail="environmentId must be a positive integer")
    return client_env_adapter.configure_lead_binding(project_id, env_id, current_user, 'bind')


@router.post("/projects/{project_id}/lead-environment/{env_id}/credential", dependencies=[Depends(require_provider_admin)])
def issue_project_lead_credential(project_id: int, env_id: int, current_user: dict = Depends(require_provider_admin)):
    return client_env_adapter.configure_lead_binding(project_id, env_id, current_user, 'issue')


@router.post("/projects/{project_id}/lead-environment/{env_id}/credential/rotate", dependencies=[Depends(require_provider_admin)])
def rotate_project_lead_credential(project_id: int, env_id: int, current_user: dict = Depends(require_provider_admin)):
    return client_env_adapter.configure_lead_binding(project_id, env_id, current_user, 'rotate')


@router.post("/projects/{project_id}/environments")
def create_client_environment(project_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    """Create a new client environment for a project."""
    return client_env_adapter.create_environment(project_id, data, current_user.get('uid'))


@router.get("/projects/{project_id}/capabilities")
def get_project_capabilities(project_id: int, current_user: dict = Depends(require_console_staff)):
    """Project backend/capability projection derived from existing module_plans.

    Deterministic server-side derivation only. Returns unknown/unavailable
    when no authoritative persisted plan exists.
    """
    return client_env_adapter.get_project_capabilities(project_id, current_user.get('uid'))


@router.get("/client-environments/{env_id}")
def get_client_environment(env_id: int, current_user: dict = Depends(require_console_staff)):
    env = client_env_adapter.get_environment(env_id, user_id=current_user.get('uid'))
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    return env


@router.post("/client-environments/{env_id}/provision")
def provision_client_environment(env_id: int, current_user: dict = Depends(require_console_staff)):
    """Safe lifecycle action: delegates to ClientEnvironmentService via model."""
    res = client_env_adapter.provision_environment(env_id, current_user.get('uid'))
    env = client_env_adapter.get_environment(env_id, user_id=current_user.get('uid'))
    if env and env.get('projectId'):
        _emit_event('project', int(env['projectId']), 'ENVIRONMENT_UPDATED', {'id': int(env['projectId']), 'envId': env_id})
    return res


@router.post("/client-environments/{env_id}/provision-modules")
def provision_client_environment_modules(env_id: int, data: dict = Body(...), current_user: dict = Depends(require_console_staff)):
    """Safe module provisioning: delegates to ClientEnvironmentService via model."""
    res = client_env_adapter.provision_modules(env_id, data, current_user.get('uid'))
    env = client_env_adapter.get_environment(env_id, user_id=current_user.get('uid'))
    if env and env.get('projectId'):
        _emit_event('project', int(env['projectId']), 'ENVIRONMENT_UPDATED', {'id': int(env['projectId']), 'envId': env_id})
    return res


@router.delete("/client-environments/{env_id}")
def delete_client_environment(env_id: int, current_user: dict = Depends(require_console_staff)):
    """Safe lifecycle action: delegates to ClientEnvironmentService via model."""
    return client_env_adapter.delete_environment(env_id, current_user.get('uid'))
