# ADR 0043: Builder Assistant Architecture & Execution Pipeline

## Status
Accepted

## Date
2026-07-19

## Context
Phase 5F introduces the AI Builder Assistant into the workspace. A naïve implementation would involve writing a separate chat service that directly talks to an LLM provider. However, this creates parallel execution pipelines, splits context management, and fractures future efforts for fully autonomous website generation (Phase 10G). 

## Decision
We mandate a unified, single AI execution architecture for Nexora Studio. The Builder Assistant will act purely as a UI coordinator and context orchestrator.

1. **Service Delegation**: `nexora.builder_assistant_service` will NOT communicate with LLMs directly. It delegates all prompts to the **Existing AI Orchestrator** (`generation_orchestrator` / Pipeline Layer).
2. **Context Segregation**: A dedicated `Context Builder` is strictly responsible for assembling the environment (active file, workspace tree, config, conversational memory). The Assistant Service requests context from the Context Builder and passes it to the Orchestrator.
3. **Conversational Memory**: We introduce `nexora.builder_conversation` tied to the Builder Session. It stores intent history, approved/rejected patches, and execution summaries. The Context Builder intelligently filters this history instead of passing raw transcripts to the LLM continuously.
4. **Patch Validation**: Before a generated patch reaches the frontend for approval, it must pass backend validation (syntax checks, stale file detection, merge conflict prevention). 
5. **Future-Proofing**: This architecture guarantees that the future Autonomous Website Generator can invoke `BuilderAssistantService.execute(intent='generate_page')` and seamlessly utilize the identical context, validation, Git checkpointing, and preview refresh mechanisms.

## Alternatives Considered
- *Separate Chat vs. Generator Pipelines*: Rejected. This results in duplicate capability registries, differing patch mechanisms, and fragmented telemetry.

## Consequences
- Requires adapting the existing `generation_orchestrator` to accept fine-grained intents (e.g., `explain`, `patch`) without requiring a full website generation lifecycle.
- Telemetry events (`ai.intent.detected`, `ai.plan.created`) must be natively emitted by the shared orchestration pipeline.

## Affected Services
- `nexora.builder_assistant_service`
- `nexora.builder_conversation`
- `nexora.generation_orchestrator`
- `Context Builder`
