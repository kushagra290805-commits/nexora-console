import type { IAIProvider } from './aiProvider';
import type { AIRequest } from '../aiRequest';
import type { AIResult, AIResponse } from '../aiResult';
import type { AISession } from '../aiSession';

export class OllamaProvider implements IAIProvider {
  async execute(session: AISession, request: AIRequest): Promise<AIResult> {
    session.log('Routing to Local Ollama...');
    // Mock simulation for foundation phase
    const response: AIResponse = {
      text: `Mocked Ollama local response for task ${request.taskId}`,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCostUsd: 0 }
    };
    if (request.structuredOutputSchema) {
      response.structuredData = { mocked: true, schemaId: request.taskId };
    }
    return { success: true, response };
  }
}
