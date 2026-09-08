from typing import Dict, Any
from .odoo_client import get_odoo_client

class ExecutionAdapter:
    """FastAPI adapter for generation execution.

    Phase 47.31 (ADR-0082): routes to the ONE canonical generation owner —
    BuilderSessionService.run_generation — through the session model's
    action_run_generation record wrapper (the action_start_runtime
    precedent). The previous target (nexora.execution_engine_service) had
    zero callers and is NOT resurrected. No orchestration exists in this
    adapter: it delegates and maps errors.
    """

    def start_execution(self, session_id: int) -> Dict[str, Any]:
        client = get_odoo_client()
        if not client.is_connected():
            return {"status": "error", "error": "Not connected to backend"}

        try:
            # Delegate to the canonical owner: the model wrapper calls
            # BuilderSessionService.run_generation(record), which enters
            # GenerationCoordinator -> GenerationRuntime ->
            # WebsiteGenerationPipeline -> engines. Full synchronous
            # generation is minutes-scale, so this delegation uses the
            # per-call timeout override (default transport timeout is
            # for ordinary reads).
            client.call(
                'nexora.builder_session',
                'action_run_generation',
                [[session_id]],
                timeout=1200.0,
            )
            return {"status": "success", "action": "execute"}
        except Exception as e:
            return {"status": "error", "error": str(e)}
