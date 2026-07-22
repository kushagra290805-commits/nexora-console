# ADR 0046: Production Validation & Quality Assurance Architecture

## Status
Accepted

## Date
2026-07-20

## Context
Phase 5I is designed to validate whether Nexora Studio is ready for production. While previous phases (up to 5H) successfully implemented the architecture for an Autonomous Website Generation Engine, architectural completeness does not inherently guarantee production readiness. We need a formalized, rigorous strategy to measure stability, correctness, fault tolerance, and generation quality under stress.

## Decision
We implement a comprehensive Production Validation & Quality Assurance Architecture. This architecture will strictly reuse the existing subsystems (`GenerationOrchestrator`, `ExecutionEngine`, `Planner`, `WorkspaceFileService`, `GitService`) without introducing parallel pipelines or mock logic. 

### 1. Separation of Production Validation from Generation
Validation must act as an objective observer of the Generation pipeline. Tying validation logic deep into the generation core risks masking flaws. By separating it into an independent evaluation layer, we ensure that the Generation Engine is tested exactly as a real user would experience it.

### 2. Quality Evaluation Strategy
An automated quality evaluation service will measure generated artifacts against industry standards (Accessibility, Responsive Design, SEO, Performance, Navigation, Broken Links, etc.). It calculates a numeric quality score, ensuring that Nexora Studio consistently produces usable, high-grade outputs.

### 3. Automated Validation Pipeline
We define a diverse test suite representing realistic business scenarios (Restaurant, Law Firm, SaaS, etc.). The pipeline verifies:
- Blueprint integrity.
- Execution Plan (DAG) resolution.
- Workspace artifact creation.
- Checkpoint commit reliability.

### 4. Failure Recovery Testing
Nexora Studio must gracefully handle catastrophic and transient failures. We will simulate backend crashes, provider timeouts, and validation failures to assert that the `ExecutionEngine` can successfully resume from the precise point of failure via topological dependency analysis, leveraging Git checkpoints for deterministic rollback.

### 5. Regression Testing & Benchmarking Methodology
We mandate strict benchmarking to ensure the AI orchestrator is performant and cost-effective. We measure Planning Time, Task Duration, Checkpoint Overhead, Memory Usage, and LLM Cost Statistics. Regression testing ensures that partial regenerations (e.g., updating only a Navbar) do not inadvertently mutate unrelated files.

### 6. Acceptance Criteria for v1.0
To qualify for the `v1.0.0 Production Ready` tag, the system must achieve:
- High Generation Success Rate (e.g., > 95% on the test suite).
- Mean Quality Score above defined thresholds.
- Perfect Architectural Compliance (Zero direct provider calls, zero filesystem mutations outside `WorkspaceFileService`).
- 100% Recovery from Simulated Interruptions.

## Alternatives Considered
- *Manual QA Testing*: Rejected due to inconsistency and lack of scalability given the non-deterministic nature of LLM outputs.
- *Mocked AI Providers*: Rejected because it fails to evaluate real token latency, context degradation, and real-world generation consistency.

## Consequences
- Requires significant time allocation to execute long-running generations.
- Benchmarking metrics may fluctuate based on live LLM provider latency.
- Strict adherence means that if an issue is found, it must be solved by addressing the root cause within the existing architecture, not by hacking around it.

## Affected Services
- `nexora.execution_engine_service` (Under test)
- `nexora.project_planner_service` (Under test)
- `nexora.generation_orchestrator` (Under test)
- `nexora.git_service` (Under test)
