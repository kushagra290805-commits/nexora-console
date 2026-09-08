from fastapi import APIRouter, HTTPException, Query, Depends, Body
from typing import Optional, Dict, Any
from pydantic import BaseModel
from adapters.project_adapter import ProjectAdapter
from adapters.session_adapter import SessionAdapter
from adapters.template_adapter import TemplateAdapter
from adapters.provider_adapter import ProviderAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter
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
from security.auth import get_current_user, create_access_token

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
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Odoo authentication failed: {str(e)}")

    token = create_access_token({"sub": username, "uid": uid, "role": "admin"})
    return {"access_token": token, "token_type": "bearer", "username": username}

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

@router.get("/dashboard/health")
def system_health():
    return dashboard_adapter.get_system_health()

@router.get("/config/odoo-settings-url")
def get_odoo_settings_url():
    from config.settings import settings
    # The action ID 32 is standard but might vary. We will just link to res.config.settings generally
    return {"url": f"{settings.ODOO_URL}/web#action=32&model=res.config.settings&view_type=form"}

# ─── Dashboard ──────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_dashboard():
    stats = dashboard_adapter.get_dashboard_stats()
    activity = dashboard_adapter.get_recent_activity()
    return {"stats": stats, "recentActivity": activity}

# ─── Projects ───────────────────────────────────────────────────────────

@router.get("/projects")
def get_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    try:
        return project_adapter.get_all_projects(search=search, status=status)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/projects/{project_id}")
def get_project(project_id: int):
    project = project_adapter.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.post("/projects")
def create_project(data: dict = Body(...)):
    try:
        return project_adapter.create_project(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.patch("/projects/{project_id}")
def update_project(project_id: int, data: dict = Body(...)):
    try:
        project_adapter.update_project(project_id, data)
        return project_adapter.get_project(project_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/projects/{project_id}")
def delete_project(project_id: int):
    try:
        project_adapter.delete_project(project_id)
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ─── Templates ──────────────────────────────────────────────────────────

@router.get("/templates")
def get_templates(search: Optional[str] = Query(None)):
    try:
        return template_adapter.get_all_templates(search=search)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/templates/{template_type}/{template_id}")
def get_template(template_type: str, template_id: int):
    template = template_adapter.get_template(template_id, template_type)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

# ─── Builder Configurations ────────────────────────────────────────────

@router.get("/builder-configurations")
def list_builder_configurations(status: Optional[str] = Query(None)):
    """Return available builder configurations for selection during session creation."""
    try:
        return {"data": builder_config_adapter.get_all(status=status)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/builder-configurations/{config_id}")
def get_builder_configuration(config_id: int):
    cfg = builder_config_adapter.get_by_id(config_id)
    if not cfg:
        raise HTTPException(status_code=404, detail="Builder Configuration not found")
    return cfg

# ─── Sessions ───────────────────────────────────────────────────────────

@router.post("/sessions")
def create_session(data: dict = Body(...)):
    try:
        return session_adapter.create_session(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sessions")
def get_sessions(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    try:
        return session_adapter.get_all_sessions(search=search, status=status)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sessions/{session_id}")
def get_session(session_id: int):
    s = session_adapter.get_session(session_id)
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return s

@router.get("/sessions/{session_id}/events")
def get_session_events(session_id: int, since_id: int = Query(0), limit: int = Query(100)):
    """Phase 47.31 (ADR-0082): the Console's runtime-event feed.

    A thin read-only projection over the EXISTING canonical event storage
    (nexora.runtime_event — the same timeline the session form and the
    pipeline subscribers write to). Generation/pipeline remains the event
    PRODUCER; the API is only the delivery boundary. No new event
    subsystem, no aggregation logic.
    """
    if limit < 1:
        limit = 1
    if limit > 500:
        limit = 500
    client = get_odoo_client()
    try:
        records = client.search_read(
            'nexora.runtime_event',
            [['builder_session_id', '=', session_id],
             ['id', '>', since_id]],
            ['id', 'runtime_type', 'event_type', 'message', 'timestamp'],
            limit=limit,
            order='id asc',
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    events = [{
        'id': r['id'],
        'runtime_type': r.get('runtime_type', ''),
        'event_type': r.get('event_type', ''),
        'message': r.get('message', ''),
        'timestamp': str(r.get('timestamp') or ''),
    } for r in records]
    return {'events': events}

@router.get("/sessions/{session_id}/files")
def get_session_files(session_id: int):
    return workspace_file_adapter.get_file_tree(session_id)

@router.get("/sessions/{session_id}/files/content")
def get_session_file_content(session_id: int, path: str = Query(...)):
    return workspace_file_adapter.get_file_content(session_id, path)

@router.put("/sessions/{session_id}/files/content")
def update_session_file_content(session_id: int, data: dict = Body(...)):
    path = data.get('path')
    content = data.get('content', '')
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return workspace_file_adapter.save_file(session_id, path, content)

@router.post("/sessions/{session_id}/files")
def create_session_node(session_id: int, data: dict = Body(...)):
    path = data.get('path')
    is_folder = data.get('is_folder', False)
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return workspace_file_adapter.create_node(session_id, path, is_folder)

@router.patch("/sessions/{session_id}/files")
def rename_session_node(session_id: int, data: dict = Body(...)):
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
def delete_session_node(session_id: int, path: str = Query(...)):
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return workspace_file_adapter.delete_node(session_id, path)

# ─── Git Integration ──────────────────────────────────────────────────

@router.get("/sessions/{session_id}/git/status")
def get_git_status(session_id: int):
    return git_adapter.get_status(session_id)

@router.post("/sessions/{session_id}/git/init")
def init_git_repo(session_id: int):
    return git_adapter.init_repo(session_id)

@router.post("/sessions/{session_id}/git/commit")
def git_commit(session_id: int, data: dict = Body(...)):
    message = data.get('message')
    if not message:
        raise HTTPException(status_code=400, detail="Commit message is required")
    files_to_stage = data.get('files_to_stage', None)
    return git_adapter.commit(session_id, message, files_to_stage)

@router.get("/sessions/{session_id}/git/history")
def get_git_history(session_id: int):
    return git_adapter.get_history(session_id)

@router.get("/sessions/{session_id}/git/branches")
def get_git_branches(session_id: int):
    return git_adapter.get_branches(session_id)

@router.post("/sessions/{session_id}/git/branches")
def create_git_branch(session_id: int, data: dict = Body(...)):
    branch_name = data.get('name')
    if not branch_name:
        raise HTTPException(status_code=400, detail="Branch name is required")
    return git_adapter.create_branch(session_id, branch_name)

@router.delete("/sessions/{session_id}/git/branches/{branch_name}")
def delete_git_branch(session_id: int, branch_name: str):
    return git_adapter.delete_branch(session_id, branch_name)

@router.post("/sessions/{session_id}/git/checkout")
def checkout_git_branch(session_id: int, data: dict = Body(...)):
    branch_name = data.get('name')
    if not branch_name:
        raise HTTPException(status_code=400, detail="Branch name is required")
    return git_adapter.checkout_branch(session_id, branch_name)

@router.post("/sessions/{session_id}/git/restore")
def restore_git_file(session_id: int, data: dict = Body(...)):
    path = data.get('path')
    if not path:
        raise HTTPException(status_code=400, detail="Path is required")
    return git_adapter.restore_file(session_id, path)

# ─── Assistant Integration ──────────────────────────────────────────────

assistant_adapter = AssistantAdapter()

@router.post("/sessions/{session_id}/assistant/execute")
def assistant_execute(session_id: int, request: AssistantExecuteRequest):
    return assistant_adapter.execute(session_id, request.intent, request.prompt, request.context)

@router.post("/sessions/{session_id}/assistant/approve")
def assistant_approve(session_id: int, request: AssistantApproveRequest):
    return assistant_adapter.approve_patch(session_id, request.file_path, request.content)

# ─── Planner Integration ────────────────────────────────────────────────

planner_adapter = PlannerAdapter()

@router.post("/sessions/{session_id}/planner/start")
def start_planner(session_id: int, request: PlannerStartRequest):
    return planner_adapter.start_planning(session_id, request.requirements)

@router.get("/sessions/{session_id}/planner/status")
def get_planner_status(session_id: int):
    return planner_adapter.get_plan_status(session_id)

# ─── Execution Engine Integration ───────────────────────────────────────

execution_adapter = ExecutionAdapter()

@router.post("/sessions/{session_id}/execution/start")
def start_execution(session_id: int):
    return execution_adapter.start_execution(session_id)

@router.get("/sessions/{session_id}/preview")
def get_session_preview(session_id: int):
    return preview_adapter.get_preview_status(session_id)

# NOTE (Phase 47.31): a second, duplicate POST /sessions registration that
# used to live here was removed. FastAPI matches the FIRST registered
# route, so the duplicate was dead code; the live registration above
# (GET /sessions block) delegates to the same canonical owner
# (SessionAdapter.create_session -> nexora.builder_session_service).


@router.post("/sessions/{session_id}/resume")
def resume_session(session_id: int):
    try:
        session_adapter.action_start(session_id)
        return {"status": "success", "action": "resume"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/pause")
def pause_session(session_id: int):
    try:
        session_adapter.action_stop(session_id)
        return {"status": "success", "action": "pause"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/terminate")
def terminate_session(session_id: int):
    try:
        session_adapter.action_terminate(session_id)
        return {"status": "success", "action": "terminate"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sessions/{session_id}/restart")
def restart_session(session_id: int):
    try:
        session_adapter.action_restart(session_id)
        return {"status": "success", "action": "restart"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/sessions/{session_id}")
def delete_session(session_id: int):
    try:
        session_adapter.delete_session(session_id)
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ─── Providers ──────────────────────────────────────────────────────────

@router.get("/providers")
def list_providers():
    providers = ['openrouter', 'replicate']
    return [provider_adapter.get_provider(p) for p in providers]

@router.get("/providers/{provider_id}")
def get_provider(provider_id: str):
    data = provider_adapter.get_provider(provider_id)
    if not data:
        raise HTTPException(status_code=404, detail="Provider not found")
    return data

@router.post("/providers/{provider_id}/test")
def test_provider(provider_id: str):
    result = provider_adapter.test_connection(provider_id)
    if result.get('success'):
        return result
    else:
        raise HTTPException(status_code=400, detail=result.get('error', 'Connection failed'))

# ─── AI Operations ──────────────────────────────────────────────────────

@router.get("/ai/jobs/running")
def get_running_jobs():
    return {"data": ai_adapter.get_running_jobs()}

@router.get("/ai/jobs/failed")
def get_failed_jobs(limit: int = Query(20)):
    return {"data": ai_adapter.get_failed_jobs(limit=limit)}

@router.get("/ai/queue")
def get_queue():
    return {"data": ai_adapter.get_queue()}

@router.get("/ai/tokens")
def get_token_usage(hours: int = Query(24)):
    return ai_adapter.get_token_usage(hours=hours)

@router.get("/ai/models/stats")
def get_model_stats():
    return {"data": ai_adapter.get_model_stats()}

@router.post("/ai/jobs/{job_id}/retry")
def retry_job(job_id: int):
    success = ai_adapter.retry_job(job_id)
    if success:
        return {"status": "success"}
    raise HTTPException(status_code=500, detail="Retry failed")

from fastapi import BackgroundTasks

def _execute_job_in_background(job_id: int):
    client = get_odoo_client()
    try:
        client.call('nexora.generation_job', 'action_start_generation', [[job_id]])
    except Exception as e:
        print(f"Background execution failed for job {job_id}: {e}")

@router.post("/ai/jobs/{job_id}/start")
def start_job(job_id: int, background_tasks: BackgroundTasks):
    background_tasks.add_task(_execute_job_in_background, job_id)
    return {"status": "success"}

# ─── Client Environments — Phase 47.38B (safe projections only) ──────────
# All routes require Console JWT (mounted via main.py). No client bearer,
# no db_name/method/model/SQL selectors, no credential material.

@router.get("/projects/{project_id}/environments")
def list_client_environments(project_id: int):
    """List safe client-environment metadata for a project."""
    return client_env_adapter.list_for_project(project_id)


@router.get("/projects/{project_id}/capabilities")
def get_project_capabilities(project_id: int):
    """Project backend/capability projection derived from existing module_plans.

    Deterministic server-side derivation only. Returns unknown/unavailable
    when no authoritative persisted plan exists.
    """
    return client_env_adapter.get_project_capabilities(project_id)


@router.get("/client-environments/{env_id}")
def get_client_environment(env_id: int):
    env = client_env_adapter.get_environment(env_id)
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    return env


@router.post("/client-environments/{env_id}/provision")
def provision_client_environment(env_id: int):
    """Safe lifecycle action: delegates to ClientEnvironmentService via model."""
    return client_env_adapter.provision_environment(env_id)


@router.delete("/client-environments/{env_id}")
def delete_client_environment(env_id: int):
    """Safe lifecycle action: delegates to ClientEnvironmentService via model."""
    return client_env_adapter.delete_environment(env_id)
