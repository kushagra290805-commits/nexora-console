# ADR 0036: Runtime Preview Engine & Architecture Isolation

## Status
Accepted

## Date
2026-07-18

## Context
During Phase 10H (Runtime Preview Engine), we required a mechanism to simulate and display real-time previews of the user's workspace without invoking external CI/CD pipelines, remote hosting environments, or live database mutations. Crucially, the preview mechanism needed to operate without exposing the core Builder data structures (e.g., `BuilderDocument`, `ProjectArchitecture`) to accidental mutation or framework-specific coupling.

## Decision
We implemented an isolated Runtime Preview Engine (`previewRuntime.ts`) orchestrated through standard internal Event Bus broadcasts (`PREVIEW_STARTED`, `PREVIEW_REFRESHING`, etc.) and a dedicated Zustand store (`previewStore.ts`). 
- **Isolation Constraint:** The Preview Engine strictly enforces read-only operations. It never reads the `BuilderStore`, `BuilderDocument`, or `ProjectArchitecture` directly. 
- **Command-Driven Initiation:** Preview lifecycles are exclusively orchestrated via explicit Commands (`startPreview`, `refreshPreview`, `stopPreview`), preventing UI components from improperly accessing or mutating runtime lifecycles.
- **Framework Registry:** Similar to the Generation pipeline, we utilized a `PREVIEW_REGISTRY` mapping string identifiers (e.g., 'react', 'nextjs', 'odoo') to decoupled Preview Adapters.

## Consequences
- **Positive:** UI components and Builder data structures remain cleanly decoupled from runtime execution logic.
- **Positive:** Preview Adapters can be mocked, paused, and hot-swapped without destabilizing the console.
- **Negative:** Maintaining state sync across the `BuilderStore` and `PreviewStore` requires diligent coordination via the workspace Event Bus.
