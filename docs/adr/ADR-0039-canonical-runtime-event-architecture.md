# ADR 0039: Canonical Runtime Event Architecture

## Status
Accepted

## Date
2026-07-19

## Context
With the expansion of the Builder Workspace tools (Event Console, Problems Panel, Git History, AI Assistant), a standardized mechanism is required to broadcast system events reliably across backend boundaries to the React UI in real-time.

## Decision
We establish a Canonical Runtime Event Architecture using a strict namespace structure (e.g., `git.commit.created`, `ai.request.started`).
- **Single Pub/Sub Hub**: All telemetry must be funneled through `nexora.runtime_event` and emitted over WebSockets via the `builder_session_service`.
- **Structured Taxonomy**: The UI (Event Console, Diagnostics) acts as a passive consumer, visually filtering the canonical streams based on severity and source rather than polling API endpoints for status changes.

## Alternatives Considered
- *Polling REST APIs*: Rejected due to latency and high server load.
- *Decentralized Websockets*: Rejected. Using a single `event_type` dictionary ensures strict schema backward compatibility.

## Consequences
- Requires continuous updating of `runtime_event_constants.py` and the `runtime_event` Selection list.
- Ensures the IDE tools reflect exact backend reality instantly.

## Affected Services
- `nexora.runtime_event` (Odoo)
- `runtime_event_constants.py`
- `EventConsole.tsx` / `ProblemsPanel.tsx` (React)
