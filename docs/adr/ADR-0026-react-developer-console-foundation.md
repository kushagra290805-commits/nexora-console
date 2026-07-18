# ADR-0026: React Developer Console Foundation

## Status
Accepted

## Context
Phase 10B transitions the primary developer interface from Odoo to a dedicated React application.
Phase 10B.1 hardened this foundation for production readiness.

## Decision
1. **Stack**: React 19, TypeScript, Vite, React Router, Zustand, React Query, Axios.
2. **Styling**: Vanilla CSS with CSS Variables. Strict separation into ui, layout, 
avigation, and eedback component types.
3. **API Integration**: Axios with interceptors handling Odoo session cookies, abstracted completely behind a dedicated services/ layer.
4. **State**: Zustand for global stores (e.g., Auth, Projects), React Query for server state cache with sensible stale time policies.
5. **Real-time**: Custom WebSocket client configured for Odoo Bus integration with auto-reconnection and heartbeats.
6. **Error Handling**: React Error Boundaries and Axios interceptor error toasts.

## Consequences
- The developer experience is entirely decoupled from the Python/XML Odoo UI.
- All styles must be maintained internally; we do not rely on utility class libraries like Tailwind.
- React components remain pure view layers, delegating API interactions to services and state to stores or hooks.
