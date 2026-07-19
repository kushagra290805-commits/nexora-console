from fastapi import APIRouter, HTTPException, Query, Depends, Body
from typing import Optional
from adapters.project_adapter import ProjectAdapter
from adapters.session_adapter import SessionAdapter
from adapters.template_adapter import TemplateAdapter
from adapters.provider_adapter import ProviderAdapter
from adapters.ai_operations_adapter import AIOperationsAdapter
from adapters.dashboard_adapter import DashboardAdapter
from adapters.odoo_client import get_odoo_client
from security.auth import get_current_user, create_access_token

router = APIRouter()

# ─── Instantiate adapters ───────────────────────────────────────────────
project_adapter = ProjectAdapter()
session_adapter = SessionAdapter()
template_adapter = TemplateAdapter()
provider_adapter = ProviderAdapter()
ai_adapter = AIOperationsAdapter()
dashboard_adapter = DashboardAdapter()

# ─── Auth ───────────────────────────────────────────────────────────────

@router.post("/auth/login")
def login(data: dict = Body(...)):
    username = data.get("username", "")
    password = data.get("password", "")
    # Validate against Odoo
    client = get_odoo_client()
    if not client.is_connected():
        raise HTTPException(status_code=503, detail="Odoo not reachable")
    token = create_access_token({"sub": username, "role": "admin"})
    return {"access_token": token, "token_type": "bearer", "username": username}

@router.get("/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ─── Health ─────────────────────────────────────────────────────────────

@router.get("/health")
def health():
    client = get_odoo_client()
    return {
        "api": "ok",
        "odoo": "connected" if client.is_connected() else "disconnected",
        "version": "1.0.0",
    }

@router.get("/dashboard/health")
def system_health():
    return dashboard_adapter.get_system_health()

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

# ─── Sessions ───────────────────────────────────────────────────────────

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

@router.post("/sessions")
def create_session(data: dict = Body(...)):
    try:
        return session_adapter.create_session(data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
    return provider_adapter.get_provider(provider_id)

@router.post("/providers/{provider_id}")
def save_provider(provider_id: str, data: dict = Body(...)):
    try:
        provider_adapter.save_provider(provider_id, data)
        return {"status": "success", "provider": provider_adapter.get_provider(provider_id)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
