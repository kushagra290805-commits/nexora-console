# ADR 0042: Git Service as Single Source of Truth & Deduplication

## Status
Accepted

## Date
2026-07-19

## Context
The IDE required robust Git integration, but duplicate Git logic was discovered in the codebase (e.g., `git_tool.py` bypassing standard channels by executing raw shell commands).

## Decision
We strictly enforce `nexora.git_service` as the single source of truth for all version control operations.
- **Backend Only**: Git commands are executed natively in Odoo. The frontend communicates entirely via strict JSON DTOs.
- **Deduplication**: Tools like `git_tool.py` have been refactored to wrap `nexora.git_service` instead of interacting with `terminal`.
- **AI Parity**: All Git methods (commit, branch, restore) must be structured such that a human developer and an autonomous AI agent consume the exact same underlying service interfaces securely.

## Alternatives Considered
- *Frontend Git Emulation / Isomorphic Git*: Rejected. Git must operate on the physical host workspace, safely isolated by backend checks.

## Consequences
- Every commit or branch change natively emits canonical telemetry (`git.commit.created`).
- Prepares the infrastructure for the AI Builder Assistant to safely create checkpoints.

## Affected Services
- `nexora.git_service` (Odoo)
- `git_adapter.py` (FastAPI)
- `git_tool.py` (Odoo)
