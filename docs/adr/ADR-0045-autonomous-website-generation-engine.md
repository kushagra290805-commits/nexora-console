# ADR 0045: Autonomous Website Generation Execution Engine

## Status
Accepted

## Date
2026-07-19

## Context
Following Phase 5G, Nexora Studio is capable of formulating a robust Project Blueprint and an Execution Plan (a DAG of capability-driven tasks). To complete Phase 5H (Autonomous Website Generation Engine), we must define how this DAG is actively executed. 
Crucially, execution must be highly resilient, resumable, and strictly obedient to existing architectural boundaries (specifically the `GenerationOrchestrator`, `WorkspaceFileService`, and `GitService`). No secondary AI pipelines or direct provider calls are permitted.

## Decision
We mandate a state-machine driven Execution Engine that systematically processes the Execution Plan DAG while delegating all AI invocations exclusively to the `GenerationOrchestrator`.

### 1. Separation of Planning and Generation
Planning (Phase 5G) acts as a deterministic, high-level scaffolding process resulting in a validated DAG. Generation (Phase 5H) is separated to ensure that execution is atomic, resumable, and safely checkpointed. By separating them, a catastrophic failure during file generation does not invalidate the entire project architecture.

### 2. Consuming the Blueprint and Execution Plan
The Execution Engine traverses the `nexora.execution_plan` DAG based on topological dependencies (`nexora.plan_dependency`). It uses the `nexora.project_blueprint` to provide global context (Information Architecture, Design System) to individual execution tasks.

### 3. GenerationOrchestrator as Single Executor
The Execution Engine does not execute LLM prompts. When an execution task requires AI generation, the Engine submits a targeted execution job to the `GenerationOrchestrator` (using standard `generation_job` / `generation_pipeline` concepts). The Orchestrator natively handles provider routing, token accounting, retries, and audit logging.

### 4. Execution Resumability
Resumability is natively achieved by persisting every task state transition to the database. The Execution Engine queries the DAG for tasks in the `pending` or `failed` state whose dependencies are completely `completed`. If the server crashes or the user pauses, execution safely resumes from the exact task it halted on.

### 5. Git Checkpoint Strategy
The Execution Engine relies entirely on `nexora.git_service`. Git checkpoints are created:
- Before execution begins.
- After every successful task completion (post-validation).
- At the boundaries of major Execution Stages.
- Upon full project completion.
No raw Git commands are used.

### 6. Validation Strategy
Every generated artifact must pass validation *before* it is committed to Git or pushed to the `WorkspaceFileService`. Validation evaluates syntax, schema adherence, and capability-specific outputs. Validation failures stop the task and trigger the failure path.

### 7. Failure Recovery and Human Intervention
When a task fails (e.g., validation failure):
1. State transitions to `Validation Failed`.
2. The Engine triggers an automatic retry via `GenerationOrchestrator`.
3. If retries are exhausted, the execution pauses. The user is prompted for Human Intervention via the UI, where they can approve a patch, modify the output, or manually rollback to the previous Git checkpoint.

### 8. Runtime Event Lifecycle
Canonical events are strictly emitted reflecting the real backend execution states. There is no fabricated progress.
Events include: `generation.started`, `stage.started`, `task.started`, `task.generated`, `task.validated`, `task.failed`, `task.retry`, `task.completed`, `stage.completed`, `preview.updated`, `generation.completed`, `generation.failed`.

### 9. No Duplicate AI Pipeline
By routing all execution logic through `GenerationOrchestrator` and all file logic through `WorkspaceFileService`, the Execution Engine acts merely as a coordinator/scheduler. It introduces no new integration logic with LLMs or the filesystem.

## Alternatives Considered
- *Monolithic Generation*: Generating the entire website in one prompt. Rejected due to insurmountable context limits, high hallucination rates, and lack of fine-grained error recovery.
- *Standalone Execution Service*: Building a parallel worker system that manages LLMs independently. Rejected due to architectural fragmentation and violation of strict ADR constraints.

## Consequences
- The DAG must be perfectly resolved; circular dependencies will halt the engine permanently.
- The `GenerationOrchestrator` must support highly granular, task-specific pipelines.

## Affected Services
- `nexora.execution_engine` (New meta-service)
- `nexora.execution_plan`, `nexora.execution_task`
- `nexora.generation_orchestrator`
- `nexora.workspace_file_service`
- `nexora.git_service`
