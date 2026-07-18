# ADR 0033: Provider-Agnostic Deployment & Estimation Foundation

## Status
Accepted

## Context
Nexora Studio projects must be deployable to various environments. Additionally, we must provide clients with accurate cost estimates (time and infrastructure) before project kickoff.

## Problem Statement
Hardcoding specific hosting vendors (like Vercel, Netlify, or Railway) creates brittle vendor lock-in. Similarly, hardcoding specific dollar values for capabilities ruins the ability of Nexora ERP to control global pricing dynamics.

## Decision
We will establish a **Provider-Agnostic** deployment and estimation foundation.
- **Deployment**: `DeploymentProfiles` are abstracted to generic targets (`Static Hosting`, `Node Hosting`, `Docker`, `VPS`, `ERP`). Vendor names are strictly prohibited in the core architecture.
- **Estimation**: The `EstimationEngine` aggregates abstract capability complexities and relies entirely on configurable rules (hourly rates, margins, risk buffers) rather than hardcoded business logic. 

## Alternatives Considered
- **Vendor-Specific Profiles**: Direct API integrations to Vercel/Netlify. Rejected to preserve flexibility and prevent core domain contamination.
- **Hardcoded Pricing**: Hardcoding "$500 for a static site". Rejected as it prevents dynamic adjustment via the ERP.

## Consequences
- **Positive**: The Builder can deploy anywhere. Swapping Vercel for Cloudflare Pages later requires zero changes to the Builder logic, only a new deployment adapter. Pricing can be globally controlled by the ERP.
- **Negative**: Requires building abstraction layers (adapters) to map our generic deployment profiles to actual vendor APIs in the future.

## Future Evolution
Nexora ERP will feed realtime pricing rules into the Estimation Engine. Abstract deployment profiles will be mapped to concrete infrastructure execution pipelines during the Deployment Execution phase.

## Cross-References
- ADR-0030: Capability-Driven Project Generation
