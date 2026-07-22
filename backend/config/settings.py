import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # Odoo
    ODOO_URL: str = os.getenv("ODOO_URL", "http://127.0.0.1:8069")
    ODOO_DB: str = os.getenv("ODOO_DB", "nexora_studio")
    ODOO_USERNAME: str = os.getenv("ODOO_USERNAME", "kushagra290805@gmail.com")
    ODOO_PASSWORD: str = os.getenv("ODOO_PASSWORD", "Admin@123")

    # JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "nexora-super-secret-jwt-2026")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # App
    APP_NAME: str = "Nexora Backend API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"

    CORS_ORIGINS: list = ["http://localhost:5173", "http://localhost:3000", "http://localhost:4173"]

settings = Settings()
