# ADR 0035: Framework-Agnostic Generator Registry

## Status
Accepted

## Date
2026-07-18

## Context
Nexora Studio projects can be deployed to various frameworks (e.g., React SPA, Next.js App Router, Odoo Website). Phase 10G required a way to translate a generic `BuilderDocument` into specific framework implementations without tightly coupling the core Builder to any single framework syntax.

## Decision
We introduced a `GeneratorRegistry` mapping string identifiers (e.g., `'react'`, `'nextjs'`, `'odoo'`) to specific `IFrameworkGenerator` implementations.
- The `generationPipeline` uses the project's `Architecture.frontendFramework` to resolve the appropriate generator at runtime.
- The `BuilderDocument` itself remains entirely agnostic, storing generic Node representations and styles.
- Each generator is strictly responsible for interpreting the Builder nodes and converting them into framework-specific output (JSX, XML, configuration files).

## Consequences
- **Positive:** The core Builder Engine is fundamentally uncoupled from the generated technology stack, adhering to the Architecture-First principle.
- **Positive:** Adding support for new frameworks (e.g., Vue, Svelte) is a matter of creating a new class implementing `IFrameworkGenerator` and registering it.
- **Negative:** Framework-specific constraints (e.g., Next.js routing structures) must be mapped carefully from the generic node structures, placing the burden of interpretation entirely on the generators.
