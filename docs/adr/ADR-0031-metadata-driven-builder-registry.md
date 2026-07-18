# ADR 0031: Metadata-Driven Builder Registry

## Status
Accepted

## Context
The Builder Session requires a Canvas for rendering UI and a Property Inspector for editing components. Historically, these tools are built with heavily hardcoded React components mapping directly to specific UI editors (e.g., a hardcoded `HeadingEditor.tsx`).

## Problem Statement
Hardcoding builder logic prevents the Builder from gracefully supporting multi-framework outputs (React, Next.js, Odoo native) and makes adding new components a highly manual process involving deep code changes.

## Decision
We will make the Builder entirely **Metadata-Driven**.
- The `ComponentRegistry` explicitly defines component definitions via `componentMetadata.ts`.
- The `BuilderCanvas` and `PropertyInspector` read this metadata dynamically. If a component defines a property of type `color`, the inspector automatically renders a color picker. 
- Validation rules, allowed children, and capability requirements are read directly from the metadata.

## Alternatives Considered
- **Hardcoded Inspectors**: Rejected due to extremely poor scalability and lack of extensibility.
- **Component Plugins**: Allowing components to supply their own React inspector components. Rejected because it binds the Builder tightly to React, whereas a metadata approach is framework-agnostic.

## Consequences
- **Positive**: Incredible extensibility. New components can be injected via simple JSON-like metadata. The Builder stays thin, framework-agnostic, and completely unaware of specific business logic.
- **Negative**: Complex UI interactions inside the property inspector (e.g., a visually complex array editor) require building robust generic metadata interpreters.

## Future Evolution
The Component Registry will expand to read component definitions dynamically from remote template stores or plugins, allowing third-party developers to contribute components without modifying the core console code.

## Cross-References
- ADR-0029: Architecture-First Builder Pipeline
