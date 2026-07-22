# ADR 0044: Autonomous Project Planning Architecture

## Status
Accepted

## Date
2026-07-19

## Context
As Nexora Studio transitions into Phase 10G (Autonomous Website Generator), the system requires a definitive blueprint for how abstract business requirements are converted into fully executable, multi-step engineering plans. To prevent architectural fragmentation, the autonomous project planner must operate within the strict boundaries established by previous ADRs (ADR-0038 through ADR-0043).

## Decision
We mandate a unified Autonomous Project Planning Architecture that acts as a meta-stage orchestrator, dynamically configuring and feeding the existing `generation_orchestrator` instead of bypassing it.

### 1. Requirements to Execution Plan
Abstract requirements (Business Name, Industry, Required Pages, Features) are parsed by a dedicated Planning Layer (`nexora.ai_planner`). The planner formulates a Directed Acyclic Graph (DAG) of logical execution tasks (e.g., Setup Environment → Scaffold UI → Implement Auth → Connect DB). Each logical task maps to a concrete Stage implementation in the `generation_orchestrator`.

### 2. Capability Selection
During the planning phase, the planner queries the `nexora.capability_registry`. It maps high-level feature requests (e.g., "User Login") to registered technical capabilities (e.g., `capability.auth.jwt`, `capability.db.postgresql`). This ensures the AI only proposes architectures supported by the active environment.

### 3. Interaction with `generation_orchestrator`
The planner does not execute the code generation itself. Instead, it synthesizes a custom `nexora.generation_pipeline` and instantiates a `nexora.generation_job` containing the dynamically selected stages in sequence. The `generation_orchestrator` is then invoked via its standard `execute_job()` entrypoint.

### 4. Task Ordering
Execution tasks are strictly ordered using topological sorting derived from capability dependencies. Core infrastructure (File Scaffold, DB Config) always precedes feature implementation (UI Components, API endpoints), ensuring logical stability during generation.

### 5. Failures and Retries
If an execution stage fails, the `generation_orchestrator` pauses execution. The Orchestrator leverages the planner to analyze the failure log, formulate a targeted patch via `nexora.provider_manager.route_request()`, and retry the specific stage. If retries exceed the configured limit, the pipeline triggers its native reverse-topological rollback mechanism to restore the workspace to a clean state.

### 6. Git Checkpoint Orchestration
Long-running generation processes are fragile. The `generation_orchestrator` is mandated to invoke `nexora.git_service.commit_session()` at the successful completion of every individual stage. If a stage fails irreparably, the workspace can be natively reverted to the previous stage's Git hash, preventing catastrophic corruption.

### 7. Runtime Event Emission
As the autonomous generator operates, it must aggressively emit canonical telemetry via `nexora.runtime_event`. The pipeline automatically broadcasts states such as `ai.plan.created`, `ai.capabilities.selected`, `generation.stage.started`, and `generation.stage.completed`. The Builder Workspace UI consumes these events natively to visualize progress without polling.

### 8. Pipeline Reuse
The planner strictly utilizes the exact same `nexora.ai_provider_manager` and `nexora.context_builder` deployed for the Builder Assistant. There is only ONE LLM execution architecture inside Nexora Studio. Autonomous generation simply leverages this pipeline on a larger, automated scale.

## Alternatives Considered
- *Monolithic Prompting*: Passing all requirements to the LLM and asking for the entire codebase at once. Rejected due to context limits, hallucination rates, and inability to checkpoint.
- *Standalone Autonomous Service*: Building a separate background service for Phase 10G. Rejected to prevent duplicated logic and fractured telemetry.

## Consequences
- Requires the `nexora.ai_planner` to be highly deterministic and heavily reliant on the `capability_registry`.
- The `generation_orchestrator` must support dynamic injection of stages rather than relying solely on pre-configured, static pipelines.

## Affected Services
- `nexora.ai_planner` (New)
- `nexora.generation_orchestrator`
- `nexora.generation_job`
- `nexora.ai_provider_manager`
