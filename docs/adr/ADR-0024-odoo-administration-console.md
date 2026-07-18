# ADR 0024: Odoo Administration Console Refactor

## Status
Accepted

## Date
2026-07-16

## Context
Nexora Studio was originally built with developer workflows directly embedded inside the Odoo backend UI. This included IDE controls, git management, preview toggles, and runtime interactions. As the platform evolves into an enterprise-scale application, housing real-time, interactive developer workflows inside an ERP backend creates severe architectural limitations:
1. **Ergonomic Friction**: Odoo's XML-driven, list-and-form paradigm is unsuited for rich, highly-reactive developer experiences (e.g., streaming AI responses, live code tree rendering, immediate preview pane feedback).
2. **Security**: Allowing developers direct backend access conflates administrative roles (system configuration, billing, overarching monitoring) with engineering tasks. 
3. **Scalability**: Interactive IDE features generate significant noise in ERP request-response cycles.

## Decision
We will systematically strip all developer workflow UI elements from the Nexora Studio Odoo module, pivoting it into an exclusive **Internal Administration Console**.
- Odoo will serve strictly as the system of record, handling orchestration, configuration, monitoring, and orchestration data.
- A decoupled, API-first **React Developer Console** will be built to consume Odoo's backend services via REST and WebSockets.
- Backend services, models, and business logic will be preserved in Odoo; only the Odoo `views/*.xml` files will be modified to hide these workflows.

### Menu Reorganization
The Odoo root menu is renamed from "Nexora Studio" to "Nexora Administration", strictly categorized into:
- **Administration** (Workspaces, Builder Sessions)
- **Monitoring** (Runtime Registry, AI Audit Logs, Runtime Events)
- **Configuration** (Builder Configurations, System Registry)

## Consequences
### Positive
- **Clear Separation of Concerns**: Odoo handles persistence, data integrity, security, and orchestration; React handles fast, reactive, developer-centric interactions.
- **Security Posture Improved**: Developer tokens and workflows are sandboxed away from ERP administrator controls.
- **API-First Forcing Function**: Removing the Odoo UI forces all business logic into the service layer, guaranteeing that the React application is utilizing battle-tested backend logic without UI coupling.

### Negative
- **Temporary Loss of UI**: Until the React Developer Console is shipped, developers have no UI for Git Operations, Preview toggles, or IDE attachments. These tasks must temporarily be orchestrated via the Python shell or backend scripts. 
- **Increased Frontend Scope**: Building the React frontend is now a hard dependency for the platform's developer viability.
