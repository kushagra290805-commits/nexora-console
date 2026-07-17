# ADR-0027: Internal Authentication & Identity Management

## Status
Accepted

## Context
Phase 10B.2.1 finalizes the internal authentication and user management system for Nexora Studio.
Nexora Studio is strictly an internal application with no public registration. The architecture now fully embraces a service-oriented design.

## Decision
1. **Service Layer Separation**: Controllers act solely as thin HTTP request validators that return a standardized GenericResponse wrapper. All business logic for authentication, users, sessions, and audits resides in uth_service.py, user_service.py, session_service.py, and udit_service.py.
2. **Identity Provider**: Odoo acts as the sole identity provider. We use es.users for all accounts.
3. **Authorization & Permissions**: Odoo Security Groups (es.groups) dictate roles. A centralized permission_registry.py statically maps these groups to granular string-based permissions (e.g., users.manage) which React consumes dynamically for UI rendering logic via PermissionGuard.
4. **Headless API**: React authenticates purely through /api/v1/auth/login and never contacts Odoo's internal /web/session/*.
5. **TypeScript Safety**: The frontend React codebase is strictly typed, eliminating all ny usages within the auth domains, utilizing dedicated services (uthService.ts, userService.ts, etc.).
6. **Security**: Passwords are securely hashed by Odoo. Usernames (login) are immutable. Account lockout is enforced after 5 failed logins.
7. **Auditing**: All events are logged in 
exora.audit.log. Session metadata is tracked in 
exora.auth.session.

## Consequences
- No custom JWT or OAuth implementation is needed.
- Developers cannot access the Odoo backend UI, protecting the ERP environment.
- The separation of controllers and services allows the backend code to be unit-tested without an active HTTP request context.
