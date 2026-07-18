# ADR 0029: Architecture-First Builder Pipeline

## Status
Accepted

## Context
The Builder Session is the orchestration layer responsible for managing the complete lifecycle of a client project in Nexora Studio. Initially, many builder applications assume a UI-first or "page builder" approach where developers visually assemble pages and attempt to retrofit architecture later. This approach fails to reliably support AI-generated applications, complex ERP integrations, or highly customized multi-framework setups.

## Problem Statement
We need a robust, deterministic pipeline that ensures no Builder document can exist, be rendered, or be populated with components that violate the underlying capabilities and infrastructure of the project. A UI-first approach risks generating features (e.g., authentication forms or appointment booking systems) without the requisite backend or database support.

## Decision
We are adopting an **Architecture-First** pipeline for the Builder Session. 
The execution pipeline is mandatory and must always follow this strict order:
`Client Requirements -> Architecture Planner -> Project Architecture -> Architecture Validation -> Capability Resolution -> Estimation Engine -> Builder Document -> Builder Store -> Canvas Rendering`

Architecture must always precede UI generation. Every technology included in a project must be explicitly justified by the selected Project Architecture.

## Alternatives Considered
- **Canvas-First / UI-First**: This is the traditional approach of website builders. It was rejected because it does not reliably dictate infrastructure constraints, making subsequent AI and ERP integrations fragile.
- **Concurrent Architecture and UI**: Allowing UI construction alongside architecture formulation. Rejected due to the high risk of synchronization errors and conflicting states.

## Consequences
- **Positive**: Complete predictability. A project that lacks a database capability will fundamentally reject components requiring database operations before the Canvas even renders. This drastically simplifies the AI's job during generation.
- **Negative**: Adds overhead before a user (or AI) can begin "painting" the screen, as they must explicitly define the architecture first.

## Future Evolution
This pipeline establishes the foundation for the AI orchestration agents, allowing an AI agent to convert client requirements into architecture, safely validate it, and only then proceed to generate a builder document.

## Cross-References
- ADR-0028: Builder Workspace Foundation
