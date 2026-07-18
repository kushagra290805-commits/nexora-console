# ADR 0025: Headless API Gateway & React Foundation

## Status
Accepted

## Date
2026-07-16

## Context
As Nexora Studio evolves into a true Enterprise application, the reliance on Odoo's native XML views for interactive developer workflows has become a bottleneck. Phase 9C successfully removed developer-facing UI elements from the backend. Phase 10A requires exposing the underlying orchestration, AI, and generation services through a Headless API Gateway to allow seamless integration with the upcoming React Developer Console.

## Decision
1. **API-First Architecture**: We will build a dedicated REST API layer using standard HTTP protocols (`type='http'`, JSON payloads) instead of relying primarily on Odoo's native JSON-RPC (`type='json'`). This guarantees frictionless integration with standard frontend libraries (e.g., Axios).
2. **Strict Service-Layer Separation**: Controllers will serve strictly as a validation and serialization layer. Absolutely no business logic will reside within the controllers. They will securely delegate to the existing `nexora_studio` and `template_store` services.
3. **One Database per Client**: Client Provisioning APIs are designed around an isolated PostgreSQL/Odoo database topology for each client, breaking away from standard single-database multi-tenancy (Odoo Companies). The master agency ERP will orchestrate these external client databases.
4. **WebSocket Abstraction**: We will leverage Odoo's native event streaming (`bus.bus`) for real-time updates (Builder Session progress, Runtime events), while keeping the architecture abstract enough to swap in a dedicated WebSocket service (e.g., Socket.io or natively managed ASGI websockets) in the future without altering API contracts.
5. **AI-Template Integration**: The Template Store APIs are augmented with AI-specific endpoints (`/recommend`, `/resolve`, `/instantiate`) to allow the React client's AI interfaces to dynamically query the template registry and instantiate complete workspaces based on AI or user selection.

## Consequences
### Positive
- The backend is fully decoupled, enabling the development of specialized React frontends, mobile applications, and third-party integrations.
- Security is enhanced by enforcing explicit REST authentication scopes and strictly isolating client data at the database level.
- Clean separation of concerns allows the AI Orchestrator and UI teams to move independently.

### Negative
- Increased boilerplate in the backend (REST controllers mapping to existing service methods).
- Future client database provisioning logic will require elevated permissions (PostgreSQL superuser or strict Odoo `base.group_system` orchestration).
