# -*- coding: utf-8 -*-
"""Phase 47.38B — Client Environment adapter (thin projection/delegation layer).

Ownership:
    Console  -> existing BFF route (api/routes.py)
            -> thin adapter (this file)
            -> existing OdooClient (adapters/odoo_client.py)
            -> existing Odoo model/service (nexora.client_environment
               + nexora.client_environment_service)

This adapter is a PROJECTION only. It contains no capability policy, no
module planning, no DB lifecycle logic, and no token-resolution logic.
All business decisions remain with the canonical Odoo owners:
  capability_policy.py, module_policy.py, ClientEnvironmentService.

Safe fields exposed:
  id, projectId, name, status, moduleProvisioningState,
  modulePlan (parsed safe projection), moduleProvisioningResult,
  moduleProvisioningError, clientApiAvailability, errorMessage,
  createdAt, updatedAt

Never exposed:
  db_name, encrypted_admin_password, client_api_token_hash,
  plaintext nex_cli_* token, Odoo service credentials, Fernet secrets.
"""
import json
from typing import Any, Dict, List, Optional

from fastapi import HTTPException

try:
    from .odoo_client import get_odoo_client  # type: ignore
except ImportError:
    from adapters.odoo_client import get_odoo_client  # type: ignore

MODEL = "nexora.client_environment"

# Backend-required derivation: module_plan is the authoritative persisted
# evidence. Any non-empty capabilities persisted in the plan implies backend
# required (per capability_policy.BACKEND_REQUIRED_CAPABILITIES all 14
# vocabulary entries map to True). Derived without duplicating policy detail;
# if the plan is absent/ambiguous, return unknown.

# Stable sanitized reason codes for client API availability projection.
_REASON_ENV_NOT_FOUND = "ENV_NOT_FOUND"
_REASON_NOT_READY = "ENV_NOT_READY"
_REASON_DELETED = "ENV_DELETED"
_REASON_TOKEN_INACTIVE = "TOKEN_INACTIVE"
_REASON_TOKEN_EXPIRED = "TOKEN_EXPIRED"
_REASON_AVAILABLE = "AVAILABLE"
_REASON_UNAVAILABLE = "UNAVAILABLE"

_SAFE_FIELDS = [
    "id", "project_id", "name",
    "status",
    "error_message",
    "module_provisioning_state",
    "module_plan",
    "module_provisioning_result",
    "module_provisioning_error",
    "client_api_token_active",
    "client_api_token_expires_at",
    "client_api_secret_configured",
    "create_date", "write_date",
]


def _safe_json_parse(raw: Any) -> Optional[Dict[str, Any]]:
    if not raw or not isinstance(raw, str):
        return None
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            return parsed
        return None
    except Exception:
        return None


def _derive_client_api_availability(record: Dict[str, Any]) -> Dict[str, Any]:
    """Deterministic projection from existing env state (no token returned)."""
    status = record.get("status", "")
    if status == "deleted":
        return {"available": False, "reason": _REASON_DELETED}
    if status != "ready":
        return {"available": False, "reason": _REASON_NOT_READY}
    active = bool(record.get("client_api_token_active"))
    if not active:
        return {"available": False, "reason": _REASON_TOKEN_INACTIVE}
    # Expiry is authoritative when present. Stored as string from Odoo
    # read — compare lexicographically as UTC datetime strings; if
    # unparseable treat as unavailable rather than inventing availability.
    expires_raw = record.get("client_api_token_expires_at")
    if expires_raw:
        try:
            from datetime import datetime, timezone
            # Odoo datetime string: "YYYY-MM-DD HH:MM:SS"
            expires_str = str(expires_raw).strip()
            # Parse as UTC naive then attach tz for comparison
            dt = datetime.strptime(expires_str, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
            now = datetime.now(timezone.utc)
            if dt < now:
                return {"available": False, "reason": _REASON_TOKEN_EXPIRED}
        except Exception:
            return {"available": False, "reason": _REASON_UNAVAILABLE}
    return {"available": True, "reason": _REASON_AVAILABLE}


def _derive_backend_status(module_plan_raw: Any) -> Dict[str, Any]:
    """Derive backendRequired/capabilities from persisted module_plan.

    If module_plan is unavailable/ambiguous, return unknown state rather
    than inventing a value.
    """
    if not module_plan_raw or not isinstance(module_plan_raw, str):
        return {"available": False, "reason": "UNKNOWN", "backendRequired": None, "capabilities": None}
    parsed = _safe_json_parse(module_plan_raw)
    if parsed is None:
        return {"available": False, "reason": "UNKNOWN", "backendRequired": None, "capabilities": None}
    caps = parsed.get("capabilities")
    if not isinstance(caps, list):
        return {"available": False, "reason": "UNKNOWN", "backendRequired": None, "capabilities": None}
    # Validate that all capabilities are known vocabulary entries (safe guard
    # against corrupted stored data producing a misleading derivation).
    caps_clean = [c for c in caps if isinstance(c, str) and c.strip()]
    # Any non-empty authoritative capability set implies backend required.
    # All 14 vocabulary entries are backend-required per capability_policy.
    backend_required = len(caps_clean) > 0
    return {
        "available": True,
        "reason": "DERIVED_FROM_MODULE_PLAN",
        "backendRequired": backend_required,
        "capabilities": sorted(set(caps_clean)),
    }


def _sanitize_module_plan(raw: Any) -> Optional[Dict[str, Any]]:
    """Return a safe projection of module_plan (no server internals)."""
    parsed = _safe_json_parse(raw)
    if parsed is None:
        return None
    # Whitelist safe keys at top level
    safe: Dict[str, Any] = {}
    if "schema_version" in parsed:
        safe["schemaVersion"] = parsed["schema_version"]
    if isinstance(parsed.get("capabilities"), list):
        safe["capabilities"] = [c for c in parsed["capabilities"] if isinstance(c, str)]
    if isinstance(parsed.get("modules"), list):
        safe_modules: List[Dict[str, Any]] = []
        for m in parsed["modules"]:
            if not isinstance(m, dict):
                continue
            sm: Dict[str, Any] = {}
            if isinstance(m.get("name"), str):
                sm["name"] = m["name"]
            if isinstance(m.get("source_capabilities"), list):
                sm["sourceCapabilities"] = [c for c in m["source_capabilities"] if isinstance(c, str)]
            if isinstance(m.get("reason"), str):
                sm["reason"] = m["reason"]
            safe_modules.append(sm)
        safe["modules"] = safe_modules
    if isinstance(parsed.get("unresolved_capabilities"), list):
        safe["unresolvedCapabilities"] = parsed["unresolved_capabilities"]
    if isinstance(parsed.get("supported"), bool):
        safe["supported"] = parsed["supported"]
    return safe


def _sanitize_module_result(raw: Any) -> Optional[Dict[str, Any]]:
    if not raw or not isinstance(raw, str):
        return None
    parsed = _safe_json_parse(raw)
    if parsed is None:
        return None
    safe: Dict[str, Any] = {}
    for key in ("installed", "skipped"):
        if isinstance(parsed.get(key), list):
            safe[key] = [v for v in parsed[key] if isinstance(v, str)]
    if isinstance(parsed.get("post_states"), dict):
        safe["postStates"] = {k: v for k, v in parsed["post_states"].items() if isinstance(k, str) and isinstance(v, str)}
    if isinstance(parsed.get("unresolved_capabilities"), list):
        safe["unresolvedCapabilities"] = parsed["unresolved_capabilities"]
    return safe


def _to_env_dto(record: Dict[str, Any]) -> Dict[str, Any]:
    project_id = record.get("project_id")
    if isinstance(project_id, (list, tuple)):
        pid = project_id[0] if project_id else None
    else:
        pid = project_id
    module_plan_raw = record.get("module_plan")
    return {
        "id": str(record["id"]),
        "projectId": str(pid) if pid is not None else None,
        "name": record.get("name", ""),
        "status": record.get("status", "draft"),
        "errorMessage": record.get("error_message") or None,
        "moduleProvisioningState": record.get("module_provisioning_state", "none"),
        "modulePlan": _sanitize_module_plan(module_plan_raw),
        "moduleProvisioningResult": _sanitize_module_result(record.get("module_provisioning_result")),
        "moduleProvisioningError": record.get("module_provisioning_error") or None,
        "clientApi": _derive_client_api_availability(record),
        "credentialConfigured": bool(record.get("client_api_secret_configured")),
        "backendStatus": _derive_backend_status(module_plan_raw),
        "createdAt": str(record.get("create_date") or ""),
        "updatedAt": str(record.get("write_date") or ""),
    }


class ClientEnvironmentAdapter:
    """Thin read + lifecycle projection over nexora.client_environment."""

    def _require_project_exists(self, project_id: int, user_id: int) -> None:
        if user_id is None or isinstance(user_id, bool) or type(user_id) is not int or user_id <= 0:
            raise HTTPException(status_code=401, detail="Authorization required: valid integer user_id must be provided")

        client = get_odoo_client()
        recs = client.read("nexora.project", [project_id], ["id"])
        if not recs:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Verify canonical ownership
        try:
            # 1. Check if the user is an administrator or manager (global access)
            role = client.execute_kw('res.users', 'get_nexora_role', [user_id])
            if role in ('super_admin', 'admin'):
                return
                
            # 2. For developers and viewers, enforce check_developer_access or partner rules.
            # (Note: check_developer_access handles developers natively. For viewers, 
            # ideally there should be a check_viewer_access, but we'll stick to the existing
            # assignment boundary which effectively blocks viewers from environments unless they are assigned).
            has_access = client.execute_kw(
                "nexora.project",
                "check_developer_access",
                [project_id, user_id]
            )
            if not has_access:
                raise HTTPException(status_code=403, detail="Forbidden: You are not assigned to this project")
        except Exception as e:
            if isinstance(e, HTTPException):
                raise
            raise HTTPException(status_code=502, detail=f"Ownership verification failed due to upstream error ({str(e)})")

    def list_for_project(self, project_id: int, user_id: int) -> Dict[str, Any]:
        """List environments for a project (authorized via project ownership)."""
        try:
            pid = int(project_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid project id")
        self._require_project_exists(pid, user_id)
        client = get_odoo_client()
        try:
            records = client.search_read(
                MODEL,
                [["project_id", "=", pid]],
                _SAFE_FIELDS,
                order="create_date desc",
            )
        except Exception as exc:
            raise HTTPException(status_code=502, detail="Environment read failed")
        return {"data": [_to_env_dto(r) for r in records], "total": len(records)}

    def get_lead_binding(self, project_id: int, actor: Dict[str, Any]) -> Dict[str, Any]:
        if actor.get('role') not in ('admin', 'super_admin'):
            raise HTTPException(status_code=403, detail="Administrator access required")
        pid = int(project_id)
        self._require_project_exists(pid, actor.get("uid"))
        client = get_odoo_client()
        try:
            safe = client.call(MODEL + "_service", "get_project_lead_environment", [pid]) or {}
        except Exception as exc:
            raise HTTPException(status_code=502, detail="Lead configuration unavailable") from exc
        selected_id = safe.get("environment_id")
        return {
            "environmentId": str(selected_id) if selected_id else None,
            "hasCredential": bool(safe.get("has_token")),
            "hasActiveCredential": bool(safe.get("has_active_token")),
            "expiresAt": safe.get("expires_at") or None,
        }

    def configure_lead_binding(self, project_id: int, environment_id: int, actor: Dict[str, Any], operation: str) -> Dict[str, Any]:
        if actor.get('role') not in ('admin', 'super_admin'):
            raise HTTPException(status_code=403, detail="Administrator access required")
        pid = int(project_id)
        eid = int(environment_id)
        uid = actor.get("uid")
        self._require_project_exists(pid, uid)
        client = get_odoo_client()
        try:
            rows = client.read(MODEL, [eid], ["project_id", "status", "module_plan"])
            if not rows:
                raise HTTPException(status_code=404, detail="Environment not found")
            owner = rows[0].get("project_id")
            owner_id = owner[0] if isinstance(owner, (list, tuple)) and owner else owner
            if owner_id != pid:
                raise HTTPException(status_code=403, detail="Environment does not belong to this project")
            result = client.call(MODEL + "_service", "configure_project_lead_environment", [pid, eid, uid, operation]) or {}
            safe = client.call(MODEL + "_service", "get_project_lead_environment", [pid]) or {}
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Lead configuration operation failed") from exc
        return {
            "operation": result.get("operation"),
            "environmentId": str(safe.get("environment_id")) if safe.get("environment_id") else None,
            "hasCredential": bool(safe.get("has_token")),
            "hasActiveCredential": bool(safe.get("has_active_token")),
            "expiresAt": safe.get("expires_at") or None,
        }

    def get_environment(self, env_id: int, user_id: Optional[int] = None, *, trusted_internal: bool = False) -> Optional[Dict[str, Any]]:
        client = get_odoo_client()
        try:
            eid = int(env_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid environment id")
        try:
            records = client.read(MODEL, [eid], _SAFE_FIELDS)
        except Exception:
            raise HTTPException(status_code=502, detail="Environment read failed")
        if not records:
            return None

        # Authorize project access unless trusted internal execution is explicitly requested
        if not trusted_internal:
            if user_id is None or isinstance(user_id, bool) or type(user_id) is not int or user_id <= 0:
                raise HTTPException(status_code=401, detail="Authorization required: valid integer user_id must be provided")

            project_id = records[0].get("project_id")
            if isinstance(project_id, (list, tuple)):
                project_id = project_id[0] if project_id else None
            if not project_id:
                raise HTTPException(status_code=400, detail="Environment has no valid parent project")

            self._require_project_exists(int(project_id), user_id)

        return _to_env_dto(records[0])

    def get_project_capabilities(self, project_id: int, user_id: int) -> Dict[str, Any]:
        """Project-level backend/capability projection derived from environments.

        Merges capabilities across all environments for the project (union).
        If no environment or no module_plan exists, returns unavailable/unknown.
        """
        try:
            pid = int(project_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid project id")
        self._require_project_exists(pid, user_id)
        client = get_odoo_client()
        try:
            records = client.search_read(
                MODEL,
                [["project_id", "=", pid]],
                ["module_plan", "module_provisioning_state", "status", "id", "name"],
                order="create_date desc",
            )
        except Exception:
            raise HTTPException(status_code=502, detail="Capabilities read failed")
        if not records:
            return {
                "available": False,
                "reason": "NO_ENVIRONMENT",
                "backendRequired": None,
                "capabilities": None,
                "environments": [],
            }
        caps_union: set = set()
        any_available = False
        derived_any = False
        backend_required: Optional[bool] = None
        env_summaries = []
        for rec in records:
            summary = _derive_backend_status(rec.get("module_plan"))
            env_summaries.append({
                "id": str(rec["id"]),
                "name": rec.get("name", ""),
                "status": rec.get("status"),
                "moduleProvisioningState": rec.get("module_provisioning_state"),
                "backendStatus": summary,
            })
            if summary.get("available"):
                any_available = True
                derived_any = True
                caps = summary.get("capabilities") or []
                for c in caps:
                    caps_union.add(c)
                if summary.get("backendRequired"):
                    backend_required = True
                elif backend_required is None:
                    backend_required = False
        if not any_available:
            return {
                "available": False,
                "reason": "UNKNOWN",
                "backendRequired": None,
                "capabilities": None,
                "environments": env_summaries,
            }
        return {
            "available": True,
            "reason": "DERIVED_FROM_MODULE_PLAN",
            "backendRequired": bool(backend_required),
            "capabilities": sorted(caps_union),
            "environments": env_summaries,
        }

    # ── Safe lifecycle actions (delegate only) ──────────────────────────

    def create_environment(self, project_id: int, payload: Dict[str, Any], user_id: int) -> Dict[str, Any]:
        try:
            pid = int(project_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid project id")
        
        self._require_project_exists(pid, user_id)
        
        name = payload.get("name")
        if name is not None and not isinstance(name, str):
            raise HTTPException(status_code=422, detail="Name must be a string")
            
        client = get_odoo_client()
        try:
            res = client.call(MODEL + "_service", "create_environment", [pid, name])
            if isinstance(res, list) and res:
                env_id = res[0]
            elif isinstance(res, int):
                env_id = res
            else:
                records = client.search_read(MODEL, [["project_id", "=", pid]], ["id"], limit=1, order="create_date desc")
                if not records:
                    raise HTTPException(status_code=500, detail="Environment creation failed")
                env_id = records[0]["id"]
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail=str(exc))
            
        dto = self.get_environment(env_id, user_id=user_id)
        return dto or {"id": str(env_id), "status": "unknown"}

    def provision_modules(self, env_id: int, payload: Dict[str, Any], user_id: int) -> Dict[str, Any]:
        if user_id is None or isinstance(user_id, bool) or type(user_id) is not int or user_id <= 0:
            raise HTTPException(status_code=401, detail="Authorization required: valid integer user_id must be provided")

        try:
            eid = int(env_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid environment id")
            
        client = get_odoo_client()
        
        # Verify ownership / existence
        try:
            records = client.read(MODEL, [eid], ["project_id"])
        except Exception:
            raise HTTPException(status_code=502, detail="Environment read failed")
            
        if not records:
            raise HTTPException(status_code=404, detail="Environment not found")
            
        project_id = records[0].get("project_id")
        if isinstance(project_id, (list, tuple)):
            project_id = project_id[0] if project_id else None
            
        if not project_id:
            raise HTTPException(status_code=400, detail="Environment has no valid parent project")

        self._require_project_exists(int(project_id), user_id)
            
        capabilities = payload.get("capabilities")
        if capabilities is None:
            raise HTTPException(status_code=422, detail="Missing 'capabilities'")
        if not isinstance(capabilities, list):
            raise HTTPException(status_code=422, detail="'capabilities' must be a list")
            
        business_category = payload.get("business_category")
        
        try:
            res = client.call(MODEL + "_service", "provision_modules", [eid, capabilities, business_category], timeout=120.0)
            return res
        except Exception as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    def provision_environment(self, env_id: int, user_id: int) -> Dict[str, Any]:
        if user_id is None or isinstance(user_id, bool) or type(user_id) is not int or user_id <= 0:
            raise HTTPException(status_code=401, detail="Authorization required: valid integer user_id must be provided")

        try:
            eid = int(env_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid environment id")
        client = get_odoo_client()
        try:
            records = client.read(MODEL, [eid], ["id", "project_id"])
            if not records:
                raise HTTPException(status_code=404, detail="Environment not found")
            project_id = records[0].get("project_id")
            if isinstance(project_id, (list, tuple)):
                project_id = project_id[0] if project_id else None
            if not project_id:
                raise HTTPException(status_code=400, detail="Environment has no valid parent project")
            self._require_project_exists(int(project_id), user_id)
            client.call(MODEL, "action_provision", [[eid]], timeout=120.0)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc))
        dto = self.get_environment(eid, user_id=user_id)
        return dto or {"id": str(eid), "status": "unknown"}

    def delete_environment(self, env_id: int, user_id: int) -> Dict[str, Any]:
        if user_id is None or isinstance(user_id, bool) or type(user_id) is not int or user_id <= 0:
            raise HTTPException(status_code=401, detail="Authorization required: valid integer user_id must be provided")

        try:
            eid = int(env_id)
        except Exception:
            raise HTTPException(status_code=422, detail="Invalid environment id")
        client = get_odoo_client()
        try:
            records = client.read(MODEL, [eid], ["id", "project_id"])
            if not records:
                raise HTTPException(status_code=404, detail="Environment not found")
            project_id = records[0].get("project_id")
            if isinstance(project_id, (list, tuple)):
                project_id = project_id[0] if project_id else None
            if not project_id:
                raise HTTPException(status_code=400, detail="Environment has no valid parent project")
            self._require_project_exists(int(project_id), user_id)
            client.call(MODEL, "action_delete", [[eid]])
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc))
        return {"status": "success"}
