# ADR 0041: Builder Workspace IDE Layout

## Status
Accepted

## Date
2026-07-19

## Context
The Builder Workspace UI rapidly became cluttered as new tools (File Explorer, Git, Preview, Terminal) were introduced. A scalable layout standard was required to prevent the UI from degrading into a complex dashboard.

## Decision
We adopt a professional IDE layout architecture:
1. **Activity Bar**: A vertical left-rail controls the visibility of the primary Left Sidebar pane (mutually exclusive tabs: Explorer, Source Control, Search).
2. **Left Sidebar**: Dedicated to file and project tree views.
3. **Center Pane**: Monaco Editor and file tabs.
4. **Bottom Panel**: A tabbed container dedicated to runtime telemetry (Event Console, Problems, Terminal).
5. **Right Sidebar**: Reserved for continuous operational insight and assistance (Runtime Status, Live Preview, AI Assistant).

## Alternatives Considered
- *Mission Control Dashboards*: Rejected. The Builder Workspace is meant to be a professional coding environment, not an administrative overview.

## Consequences
- Establishes a permanent spatial contract for future features (e.g., extensions, build output).
- Promotes focus and scalability.

## Affected Services
- `BuilderWorkspace.tsx`
- `ActivityBar.tsx`
