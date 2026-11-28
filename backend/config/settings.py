import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # Odoo — service-account credentials for the canonical BFF boundary.
    # Phase 47.31 (ADR-0082): NO hardcoded production credentials. The BFF
    # refuses to start against Odoo with empty values (fails safe) instead
    # of silently executing as an unintended account.
    ODOO_URL: str = "http://127.0.0.1:8069"
    ODOO_DB: str = "nexora_studio"
    ODOO_USERNAME: str = ""
    ODOO_PASSWORD: str = ""

    JWT_SECRET: str = ""
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # App
    APP_NAME: str = "Nexora Backend API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    CORS_ORIGINS: list = ["http://localhost:5173", "http://localhost:3000", "http://localhost:4173"]

    def __init__(self):
        self.ODOO_URL = os.getenv("ODOO_URL", "http://127.0.0.1:8069")
        self.ODOO_DB = os.getenv("ODOO_DB", "nexora_studio")
        self.ODOO_USERNAME = os.getenv("ODOO_USERNAME", "")
        self.ODOO_PASSWORD = os.getenv("ODOO_PASSWORD", "")
        self.JWT_SECRET = os.getenv("JWT_SECRET", "")
        self.DEBUG = os.getenv("DEBUG", "false").lower() == "true"
        self.PUBLIC_WEBSITE_ORIGINS = [v.strip().rstrip('/') for v in os.getenv(
            'PUBLIC_WEBSITE_ORIGINS','http://localhost:5174,http://127.0.0.1:5174').split(',') if v.strip()]


def _ensure_safe_defaults(target_settings=None):
    """Fail-safe credential posture for the canonical boundary.

    - In production (DEBUG=false), startup strictly fails if JWT_SECRET is missing,
      insecure (<32 chars), or matches known weak placeholders, or if Odoo
      credentials are unset.
    - In development (DEBUG=true), a missing JWT secret generates a random per-process
      key and logs a loud warning.
    """
    import logging
    import secrets

    target = target_settings or settings
    log = logging.getLogger("api")
    insecure_placeholders = {"secret", "changeme", "change_me", "default", "admin", "nexora_secret"}

    if not target.DEBUG:
        if not target.JWT_SECRET or len(target.JWT_SECRET) < 32 or target.JWT_SECRET.lower() in insecure_placeholders:
            raise RuntimeError(
                "CRITICAL SECURITY FAILURE: Production mode (DEBUG=false) requires an explicit, "
                "cryptographically secure JWT_SECRET of at least 32 characters in the environment."
            )
        if not target.ODOO_USERNAME or not target.ODOO_PASSWORD:
            raise RuntimeError(
                "CRITICAL SECURITY FAILURE: Production mode (DEBUG=false) requires explicit "
                "ODOO_USERNAME and ODOO_PASSWORD environment variables."
            )
    else:
        if not target.JWT_SECRET:
            target.JWT_SECRET = secrets.token_urlsafe(48)
            log.warning(
                "JWT_SECRET is not set — generated a random per-process secret. "
                "Console sessions will not survive BFF restarts. Set JWT_SECRET "
                "in the environment for stable deployments."
            )
        if not target.ODOO_USERNAME or not target.ODOO_PASSWORD:
            log.warning(
                "ODOO_USERNAME/ODOO_PASSWORD are not set — the BFF cannot "
                "authenticate to Odoo. Configure the service account via "
                "environment variables (never in source)."
            )


settings = Settings()
_ensure_safe_defaults()

