# Session Management

## Odoo Native Sessions
We use Odoo's native session tracking (ir.sessions / filesystem) via the session_id cookie.

## Nexora Session Tracking

exora.auth.session provides a metadata layer on top of native sessions to allow:
- Tracking IP Address and Browser metadata.
- Forcing logouts via Odoo administration.
- Historical auditing of active vs. logged-out sessions.
