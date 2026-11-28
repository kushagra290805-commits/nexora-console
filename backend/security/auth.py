import jwt
import hashlib
from datetime import datetime, timedelta
from typing import Optional
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from config.settings import settings

bearer_scheme = HTTPBearer(auto_error=False)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.JWT_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme)
) -> dict:
    """Dependency: validates JWT and returns the current user payload."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Authorization required")
    return decode_token(credentials.credentials)


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme)
) -> Optional[dict]:
    """Dependency: returns current user or None (for optional auth routes)."""
    if not credentials:
        return None
    try:
        return decode_token(credentials.credentials)
    except Exception:
        return None


STAFF_ROLES = {"super_admin", "admin", "developer"}


def require_provider_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get('role') not in {'super_admin', 'admin'}:
        raise HTTPException(status_code=403, detail='Provider administrator access required')
    return current_user

def require_agency_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get('role') not in {'super_admin','admin'}:
        raise HTTPException(status_code=403,detail='Agency administrator access required')
    return current_user


def require_console_staff(
    current_user: dict = Depends(get_current_user)
) -> dict:
    """Dependency: permits only authorized agency staff (super_admin, admin, developer).

    Rejects authenticated clients or unauthorized roles with 403 Forbidden.
    Unauthenticated requests are rejected with 401 by get_current_user.
    """
    role = current_user.get("role")
    if role not in STAFF_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Agency staff access required"
        )
    return current_user


def require_client_user(
    current_user: dict = Depends(get_current_user)
) -> dict:
    """Dependency: permits only authenticated clients with a valid partner identity.

    Rejects staff or unauthorized roles with 403 Forbidden.
    Rejects clients with missing, non-integer, or invalid (<=0) partner_id with 403 Forbidden.
    Unauthenticated requests are rejected with 401 by get_current_user.
    """
    role = current_user.get("role")
    if role != "client":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Client portal access required"
        )
    partner_id = current_user.get("partner_id")
    if partner_id is None or isinstance(partner_id, bool) or not isinstance(partner_id, int) or partner_id <= 0:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Valid client partner identity required"
        )
    return current_user


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed
