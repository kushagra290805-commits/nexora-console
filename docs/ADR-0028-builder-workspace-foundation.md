# ADR 0028: Builder Workspace Foundation

## Status
Accepted

## Context
As Nexora Developer Console evolves, it transitions from a simple administration dashboard to a comprehensive Builder Workspace capable of managing live sessions, templates, realtime integrations with the Antigravity IDE, and AI orchestrations. The React frontend architecture currently handles basic authentication but lacks the structural maturity to cleanly separate domains (Dashboard, Projects, Templates, Sessions) and manage future realtime state complexities.

## Decisions

### 1. Feature Architecture
We are adopting a feature-folder structure (`src/features/`) to house business-specific pages and their localized components. Global reusable UI elements remain in `src/components/`, while feature-specific logic is encapsulated. This prevents the `components/` directory from becoming a monolithic dumping ground.

### 2. Repository Pattern
To prepare for a gradual migration from mock data to Odoo backend APIs without breaking the UI or React Query hooks, we introduce a Repository Layer (`src/repositories/`).
- **Flow**: React Component → React Query Hook → Repository → Service (or Mock Provider).
- **Benefit**: Hooks request data from Repositories. Repositories decide the data source. Services strictly handle network requests.

### 3. Builder Workspace Orchestration
We introduce a dedicated `builderWorkspaceService.ts` to orchestrate workspace operations (`openWorkspace`, `synchronizeWorkspace`). This keeps the workspace lifecycle distinct from standard project CRUD operations or session tokens.

### 4. Domain-Specific Typing
The monolithic `models.ts` file is deprecated in favor of granular types in `src/types/` (e.g., `project.ts`, `session.ts`, `workspace.ts`).

### 5. Future-Proof Workspace State
A dedicated `workspaceStore.ts` (via Zustand) is established. While currently managing basic focus state, it includes placeholders for `WorkspaceEvent`, `WorkspaceProgress`, and `WorkspaceNotification`. This prepares the architecture for WebSocket and IDE realtime integrations without implementing the logic prematurely.

## Consequences
- **Positive**: High modularity, testability, and isolated blast radiuses for future Builder IDE phases. Mock data can be swapped for API endpoints strictly at the Repository layer.
- **Negative**: Increased initial boilerplate (Services + Repositories + Hooks + Stores) for simple data fetches.

## Compliance
This architecture adheres strictly to our constraint of using Vanilla CSS (no Tailwind), avoiding business logic in React components, and completely isolating the frozen authentication layer.
