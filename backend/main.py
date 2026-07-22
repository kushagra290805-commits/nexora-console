import time
import uuid
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from api.routes import router
from api.ws import router as ws_router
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
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS + ["*"],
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
app.include_router(router, prefix="/api/v1", tags=["API v1"])
app.include_router(ws_router, tags=["WebSocket"])
