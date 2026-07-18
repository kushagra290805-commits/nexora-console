# ADR 0030: Capability-Driven Project Generation

## Status
Accepted

## Context
As Nexora Studio scales to support everything from simple static landing pages to complex Odoo-integrated ERP systems, we cannot afford monolithic project templates or assumed infrastructure. Features like Authentication, Appointment Booking, and Inventory Management require varying combinations of APIs, databases, and third-party integrations.

## Problem Statement
How do we ensure that a project strictly only provisions the infrastructure and code necessary for its selected features, avoiding bloat and preventing illegal architecture states (e.g., ERP features without a database)?

## Decision
We will employ a **Capability-Driven** approach. 
We introduced a `CapabilityRegistry` and a `CapabilityResolver`.
- The Registry acts as the source of truth for all features, explicitly defining their dependencies, conflicts, required backends, and effort estimates.
- The Resolver recursively expands a selected capability (e.g., "Appointment Booking") into its full dependency graph (e.g., "Backend API", "Database", "Email").

All project features must be derived from resolved capabilities.
Odoo, Backend, Database, Authentication, and other infrastructure are entirely optional and must **never** be assumed by the Builder.

## Alternatives Considered
- **Fixed Boilerplates**: Rejected as they become impossible to maintain when supporting multiple frameworks and an arbitrary combination of features.
- **User-Defined Infrastructure**: Allowing users to explicitly toggle "Backend", "Database", etc. Rejected because users should select *capabilities* (business goals) and the system should infer the required infrastructure.

## Consequences
- **Positive**: We achieve extreme modularity. A static site receives zero backend overhead. An ERP site receives exactly what it needs. Invalid states are caught immediately by the `architectureValidator`.
- **Negative**: Capability dependency mapping must be rigorously maintained. If a capability fails to declare a database dependency, the generated project will be broken.

## Future Evolution
Future AI agents will operate entirely in capability space, selecting capabilities based on natural language requests, and relying on the resolver to provision the rest.

## Cross-References
- ADR-0029: Architecture-First Builder Pipeline
