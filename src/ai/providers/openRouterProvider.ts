import type { IAIProvider } from './aiProvider';
import type { AIRequest } from '../aiRequest';
import type { AIResult, AIResponse } from '../aiResult';
import type { AISession } from '../aiSession';

export class OpenRouterProvider implements IAIProvider {
  async execute(session: AISession, request: AIRequest): Promise<AIResult> {
    session.log('Routing to OpenRouter...');
    // Mock simulation for foundation phase
    const response: AIResponse = {
      text: `Mocked OpenRouter response for task ${request.taskId}`,
      usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30, estimatedCostUsd: 0.001 }
    };
    if (request.structuredOutputSchema) {
      response.structuredData = { mocked: true, schemaId: request.taskId };
    }
    return { success: true, response };
  }
}
