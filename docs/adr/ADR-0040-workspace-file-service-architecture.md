# ADR 0040: Workspace File Service Architecture

## Status
Accepted

## Date
2026-07-19

## Context
The IDE requires the ability to safely traverse, read, and mutate files across multiple Builder Sessions. Directly exposing the OS file system to the FastAPI adapter or frontend poses severe security risks (e.g., directory traversal).

## Decision
All file operations must securely route through `nexora.workspace_file_service` in the Odoo backend.
- **Physical Boundary**: The Odoo service resolves all session IDs to physical workspace paths internally. The frontend only requests paths relative to the session root.
- **Service Layer**: Operations (save, delete, create) are wrapped by the FastAPI `WorkspaceFileAdapter`. The IDE never directly executes shell commands to modify files.

## Alternatives Considered
- *FastAPI Direct Access*: Rejected. Moving file system logic to FastAPI bypasses Odoo's permission and validation rules, severing telemetry.

## Consequences
- Guarantees strict directory isolation per session.
- Allows Odoo to organically emit `file.saved`, `file.deleted` events.

## Affected Services
- `nexora.workspace_file_service` (Odoo)
- `WorkspaceFileAdapter` (FastAPI)
