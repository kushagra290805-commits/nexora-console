# API Reference: Authentication

All endpoints respond with the GenericResponse schema:
`json
{
  "status": "success" | "error",
  "message": "String",
  "data": { ... }
}
`

- POST /api/v1/auth/login: Authenticate and start session.
- POST /api/v1/auth/logout: Destroy current session.
- GET /api/v1/auth/session: Retrieve current session state and permissions.
- POST /api/v1/auth/change-password: Change own password.
- POST /api/v1/auth/reset-password: (Admin only) Reset a user's password.
- GET /api/v1/users: (Admin only) List all Nexora users.
- POST /api/v1/users/<id>/unlock: (Admin only) Unlock an account.
- GET /api/v1/sessions: (Admin only) View tracked sessions.
- POST /api/v1/sessions/<id>/force-logout: (Super Admin only) Mark session as invalid.
- GET /api/v1/audit: (Admin only) Fetch paginated audit logs.
