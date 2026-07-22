# ADR 0038: Builder Session Service Restoration

## Status
Accepted

## Date
2026-07-19

## Context
During the transition to the FastAPI frontend adapter (Phase 5), the backend `builder_session_service` suffered regressions where state logic and event emission were bypassed in favor of frontend-only mock representations. This led to orphaned sessions and disconnected lifecycle events.

## Decision
We mandate the restoration and strict enforcement of the `nexora.builder_session_service` as the sole orchestrator of the Builder Session lifecycle.
- **Backend Authority**: The frontend IDE must exclusively use the existing Builder Session contracts (Resume, Pause, Stop, Restart) via the FastAPI layer. 
- **No Mock Data**: Frontend adapters are forbidden from manufacturing session states or lifecycle metrics.
- **Event Binding**: The session service remains the only component authorized to start/stop the attached runtimes and emit global lifecycle events.

## Alternatives Considered
- *Frontend state management (Redux/Zustand)*: Rejected. Moving state management to the frontend causes desync between the Odoo database and the IDE.

## Consequences
- Requires updating the FastAPI `SessionAdapter` to transparently route commands to the Odoo service.
- Ensures a 1:1 mapping between the frontend's perceived state and the database reality.

## Affected Services
- `nexora.builder_session_service` (Odoo)
- `session_adapter.py` (FastAPI)
- `TopToolbar.tsx` (React)
