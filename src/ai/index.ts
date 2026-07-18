import { PROVIDER_REGISTRY } from './registry/providerRegistry';
import { OpenRouterProvider } from './providers/openRouterProvider';
import { OpenAIProvider } from './providers/openAIProvider';
import { AnthropicProvider } from './providers/anthropicProvider';
import { GeminiProvider } from './providers/geminiProvider';
import { OllamaProvider } from './providers/ollamaProvider';

PROVIDER_REGISTRY.register('openrouter', new OpenRouterProvider());
PROVIDER_REGISTRY.register('openai', new OpenAIProvider());
PROVIDER_REGISTRY.register('anthropic', new AnthropicProvider());
PROVIDER_REGISTRY.register('gemini', new GeminiProvider());
PROVIDER_REGISTRY.register('ollama', new OllamaProvider());

export * from './aiContext';
export * from './aiRequest';
export * from './aiResult';
export * from './aiSession';
export * from './aiOrchestrator';
export * from './taskPlanner';
export * from './contextBuilder';
export * from './structuredOutputs';
