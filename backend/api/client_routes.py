# -*- coding: utf-8 -*-
"""Phase 47.35 — Client API routes (thin, within the ONE canonical BFF).

Trust model:
    Client Principal  = per-environment API token (Bearer), validated
                        Odoo-side by the canonical owner
                        (nexora.client_environment_service) — the token,
                        never a db_name/environment id, is the resolution
                        key, so tenant crossing is structurally impossible.
    Agency Console    = existing JWT (security.auth.get_current_user);
                        structurally cannot authenticate client routes and
                        vice versa (different credential classes).

These routes ONLY delegate to the Odoo owner and map its stable,
sanitized error codes to HTTP semantics. No Odoo internals, no stack
traces, no credentials, no db_name are ever exposed or accepted.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from adapters.odoo_client import get_odoo_client

logger = logging.getLogger("api")

client_bearer = HTTPBearer(auto_error=False)
client_router = APIRouter()

# Stable, sanitized error contract from the Odoo owner (see
# services/client_environment_service.py, Phase 47.35 section).
CLIENT_ERROR_STATUS = {
    'CLIENT_AUTH_INVALID': 401,
    'CLIENT_AUTH_EXPIRED': 401,
    'CLIENT_ENV_DELETED': 410,
    'CLIENT_ENV_NOT_READY': 503,
    'CLIENT_CAPABILITY_UNAVAILABLE': 403,
    'CLIENT_DB_UNAVAILABLE': 503,
    'CLIENT_REQUEST_INVALID': 422,
    'CLIENT_BACKEND_ERROR': 502,
}

CLIENT_SERVICE = 'nexora.client_environment_service'


def _get_client_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(client_bearer),
) -> str:
    """Dependency: extract the client bearer token (presence only —
    validation is owned Odoo-side; nothing about the token is logged)."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Client authentication required")
    return credentials.credentials


def _call_client_api(method: str, args: list, timeout: float = 30.0) -> dict:
    """Delegate to the canonical Odoo owner and map the error contract.

    Never logs the token; unexpected transport failures are sanitized to
    a generic 502 (the global handler never sees client-route internals).
    """
    try:
        result = get_odoo_client().call(CLIENT_SERVICE, method, args, timeout=timeout)
    except Exception as exc:
        # Sanitized: log type only, never args (they contain the token).
        logger.error("client api backend call failed (method=%s): %s",
                     method, type(exc).__name__)
        raise HTTPException(status_code=502, detail="Client backend unavailable")
    if not isinstance(result, dict) or 'ok' not in result:
        raise HTTPException(status_code=502, detail="Client backend error")
    if not result.get('ok'):
        code = result.get('error_code', 'CLIENT_BACKEND_ERROR')
        raise HTTPException(
            status_code=CLIENT_ERROR_STATUS.get(code, 502), detail=code)
    return result


class LeadInput(BaseModel):
    """Explicit field whitelist for lead creation — nothing else is read
    from the request, and no model/method/db fields exist on this model."""
    name: str = Field(..., min_length=1, max_length=200)
    email: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=100)
    message: Optional[str] = Field(None, max_length=4000)


@client_router.get("/whoami")
def client_whoami(token: str = Depends(_get_client_token)):
    """Authenticated client identity + server-derived capabilities."""
    return _call_client_api('client_api_whoami', [token])


@client_router.get("/health")
def client_health(token: str = Depends(_get_client_token)):
    """Client environment + backend health (sanitized)."""
    return _call_client_api('client_api_health', [token])


@client_router.get("/products")
def client_products(
    token: str = Depends(_get_client_token),
    limit: int = Query(50, ge=1, le=100),
):
    """Capability 'products': read products from the client's own Odoo DB."""
    return _call_client_api('client_api_list_products', [token, limit])


@client_router.post("/leads")
def client_create_lead(
    lead: LeadInput,
    token: str = Depends(_get_client_token),
):
    """Capability 'leads': create a lead in the client's own Odoo DB."""
    return _call_client_api('client_api_create_lead', [token, lead.model_dump()])
