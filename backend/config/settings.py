import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # Odoo — service-account credentials for the canonical BFF boundary.
    # Phase 47.31 (ADR-0082): NO hardcoded production credentials. The BFF
    # refuses to start against Odoo with empty values (fails safe) instead
    # of silently executing as an unintended account.
    ODOO_URL: str = os.getenv("ODOO_URL", "http://127.0.0.1:8069")
    ODOO_DB: str = os.getenv("ODOO_DB", "nexora_studio")
    ODOO_USERNAME: str = os.getenv("ODOO_USERNAME", "")
    ODOO_PASSWORD: str = os.getenv("ODOO_PASSWORD", "")

    # JWT — Phase 47.31: a missing JWT_SECRET generates a random per-process
    # secret (sessions reset on restart, which is safe-by-default) and logs
    # a warning; deployments set JWT_SECRET explicitly.
    JWT_SECRET: str = os.getenv("JWT_SECRET", "")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # App
    APP_NAME: str = "Nexora Backend API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"

    CORS_ORIGINS: list = ["http://localhost:5173", "http://localhost:3000", "http://localhost:4173"]


def _ensure_safe_defaults():
    """Phase 47.31: fail-safe credential posture for the canonical boundary.

    - A missing JWT secret becomes a random per-process key (never a
      shared constant committed to source).
    - Empty Odoo service-account credentials log a loud warning; the
      OdooClient already refuses to connect without them.
    """
    import logging
    import secrets

    log = logging.getLogger("api")
    if not settings.JWT_SECRET:
        settings.JWT_SECRET = secrets.token_urlsafe(48)
        log.warning(
            "JWT_SECRET is not set — generated a random per-process secret. "
            "Console sessions will not survive BFF restarts. Set JWT_SECRET "
            "in the environment for stable deployments."
        )
    if not settings.ODOO_USERNAME or not settings.ODOO_PASSWORD:
        log.warning(
            "ODOO_USERNAME/ODOO_PASSWORD are not set — the BFF cannot "
            "authenticate to Odoo. Configure the service account via "
            "environment variables (never in source)."
        )


settings = Settings()
_ensure_safe_defaults()
