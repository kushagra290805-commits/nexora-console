# ADR 0037: Virtual File System & Preview Execution Separation

## Status
Accepted

## Date
2026-07-18

## Context
A critical architectural mandate for Nexora Builder is that Preview rendering must never regenerate code itself. With the introduction of the Deterministic Code Generation Engine (Phase 10G) and the Virtual File System (VFS), the system required a definitive boundary establishing how preview runtimes consume code. 

## Decision
We enforce a strict separation of concerns between code generation and preview execution:
- **One-Way Pipeline:** The execution pipeline flows deterministically: `Builder Document → Generation Pipeline → Virtual File System → Preview Runtime`. 
- **Execution Barrier:** The Preview Engine consumes *only* `VirtualDirectory` and `VirtualFile` artifacts. It possesses zero knowledge of how those files were generated, meaning no preview adapter (React, Next.js, Odoo) is capable of modifying or regenerating source code.
- **Refresh Isolation:** When a refresh is triggered, the Generation Pipeline must produce a new Virtual File System, which is subsequently injected into the active Preview Runtime.

## Consequences
- **Positive:** Perfect determinism. The exact artifact output generated is identical to the one previewed, eliminating "works in preview, fails in production" paradigms.
- **Positive:** The Preview Engine is significantly simpler, constrained purely to mounting, serving, and tearing down virtual environments.
- **Negative:** HMR (Hot Module Replacement) requires generating an entirely new Virtual File System on every edit before the preview can be refreshed, which may introduce micro-latencies compared to direct DOM-mutating previews.
