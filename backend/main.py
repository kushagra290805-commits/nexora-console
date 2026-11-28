import time
import uuid
from fastapi import FastAPI, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from api.routes import router, public_router
from api.ws import router as ws_router
from api.client_routes import client_router
from api.consultation_routes import public_consultations, admin_consultations
from config.settings import settings

import instrument_backend
instrument_backend.patch_fastapi()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Nexora Backend — FastAPI BFF layer for the Nexora Console.",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# ─── CORS ───────────────────────────────────────────────────────────────
# Phase 47.31 (ADR-0082): credentials-capable CORS must never combine with
# a wildcard origin — the explicit allow-list from settings is the contract.
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(settings.CORS_ORIGINS+settings.PUBLIC_WEBSITE_ORIGINS)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Global error handler ───────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__},
    )

# ─── Root health endpoint ───────────────────────────────────────────────
@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "version": settings.APP_VERSION}

# ─── Include routers ────────────────────────────────────────────────────
# Phase 47.31 (ADR-0082): the canonical boundary's authentication posture:
#   * public_router (login, health) is mounted unauthenticated;
#   * every other /api/v1 route requires the EXISTING JWT mechanism
#     (security.auth.get_current_user — passwords verify against Odoo).
from security.auth import get_current_user
app.include_router(router, prefix="/api/v1", tags=["API v1"],
                   dependencies=[Depends(get_current_user)])
app.include_router(public_router, prefix="/api/v1", tags=["Auth & Health"])
app.include_router(public_consultations,prefix='/api/v1',tags=['Agency consultation'])
app.include_router(admin_consultations,prefix='/api/v1',tags=['Agency administrator intake'])
# Phase 47.35: client-facing routes within the SAME canonical boundary.
# These use the CLIENT token credential (per-environment API token,
# validated Odoo-side) — NOT the console JWT dependency; the two
# credential classes are structurally separated (a console JWT cannot
# authenticate client routes and vice versa).
app.include_router(client_router, prefix="/api/v1/client", tags=["Client API"])
app.include_router(ws_router, tags=["WebSocket"])

@app.on_event("startup")
async def startup_event():
    import builtins
    import asyncio
    builtins._fastapi_loop = asyncio.get_running_loop()
