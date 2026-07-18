# ADR-0023: Modular AI Provider Architecture Extension (OpenRouter)

## Status
Accepted (2026-07-16)

## Context
During Phase 9B development, we required an alternative AI provider to test capabilities beyond local models (Ollama), specifically utilizing `tencent/hy3:free` for development purposes. The platform's original architecture relied primarily on local models with a fallback to paid cloud services (OpenAI, Claude, Gemini) when configured. 

The requirement was to integrate OpenRouter as a primary development provider without hardcoding configuration, compromising architectural purity, or modifying the Provider Manager's abstraction layer. OpenRouter acts as an aggregator, providing access to multiple models through a single API interface.

## Decision
We decided to integrate OpenRouter as a standard adapter conforming strictly to `nexora.ai_adapter_base` and to use `ir.config_parameter` for all configuration.

### 1. Standardized Configuration Architecture
Instead of storing API keys or URLs in the adapter code or hardcoding them in model definitions, all OpenRouter configurations are mapped directly to Odoo's `ir.config_parameter` with the `nexora.openrouter.*` prefix:

- `nexora.openrouter.api_key`: The bearer token (intentionally left empty in seed data to prevent accidental commits).
- `nexora.openrouter.base_url`: Default `https://openrouter.ai/api/v1`.
- `nexora.openrouter.default_model`: Default `tencent/hy3:free`.
- `nexora.openrouter.enabled`: Boolean toggle.
- `nexora.openrouter.timeout`: Request timeout in seconds.

### 2. Provider Manager & Cost Router Integration
The Cost Router (`nexora.ai_cost_router`) has been temporarily configured for Phase 9B development to route all tasks (simple, medium, complex) to OpenRouter first, falling back to Ollama. 

**Development Default Routing:**
```
simple_task     -> openrouter -> ollama
documentation   -> openrouter -> ollama
review_task     -> openrouter -> ollama
code_generation -> openrouter -> ollama
bug_fixing      -> openrouter -> ollama
security_review -> openrouter -> ollama
quality_pass    -> openrouter -> ollama
```

This routing remains completely configurable without code changes via the corresponding `nexora.cost_router_tier_<tier>` parameters.

### 3. Settings UI Integration
The configuration parameters were exposed in `ResConfigSettings` to allow administrators to easily enable/disable the provider, change the API key, or switch the default development model (e.g., from `tencent/hy3:free` to `deepseek/deepseek-v3` or `qwen/qwen3-coder`) without requiring developer intervention.

## Consequences

**Positive:**
- Complete separation of configuration and logic.
- Switching development models across the entire Nexora Studio platform requires only a single configuration change.
- Safe testing environment: developers can toggle `nexora.openrouter.enabled` or clear the API key to instantly fall back to local Ollama.
- OpenRouter acts as a single integration point for dozens of leading models, preventing the need to write separate adapters for DeepSeek, Qwen, Mistral, Llama, etc.

**Negative/Risks:**
- OpenRouter API reliability depends on a third-party service; local Ollama must remain functional as a fallback.
- Context limits and pricing models vary dramatically across OpenRouter models; administrators must ensure the configured default model supports the `max_tokens` requested by the generation pipeline.
