export interface ModelMetadata {
  id: string;
  provider: string;
  name: string;
  contextWindow: number;
  supportsVision: boolean;
  supportsToolCalling: boolean;
  supportsStructuredOutput: boolean;
  costPer1kPromptTokens?: number;
  costPer1kCompletionTokens?: number;
}

class ModelRegistry {
  private models = new Map<string, ModelMetadata>();

  register(model: ModelMetadata) {
    this.models.set(model.id, model);
  }

  get(id: string): ModelMetadata | undefined {
    return this.models.get(id);
  }

  listByProvider(provider: string): ModelMetadata[] {
    return Array.from(this.models.values()).filter(m => m.provider === provider);
  }
}

export const MODEL_REGISTRY = new ModelRegistry();

// Register foundational models
MODEL_REGISTRY.register({
  id: 'gpt-4o',
  provider: 'openai',
  name: 'GPT-4o',
  contextWindow: 128000,
  supportsVision: true,
  supportsToolCalling: true,
  supportsStructuredOutput: true,
  costPer1kPromptTokens: 0.005,
  costPer1kCompletionTokens: 0.015
});

MODEL_REGISTRY.register({
  id: 'claude-3-5-sonnet',
  provider: 'anthropic',
  name: 'Claude 3.5 Sonnet',
  contextWindow: 200000,
  supportsVision: true,
  supportsToolCalling: true,
  supportsStructuredOutput: true,
  costPer1kPromptTokens: 0.003,
  costPer1kCompletionTokens: 0.015
});
