import type { IAIProvider } from './aiProvider';
import type { AIRequest } from '../aiRequest';
import type { AIResult, AIResponse } from '../aiResult';
import type { AISession } from '../aiSession';

export class AnthropicProvider implements IAIProvider {
  async execute(session: AISession, request: AIRequest): Promise<AIResult> {
    session.log('Routing to Anthropic Claude...');
    // Mock simulation for foundation phase
    const response: AIResponse = {
      text: `Mocked Anthropic response for task ${request.taskId}`,
      usage: { promptTokens: 15, completionTokens: 25, totalTokens: 40, estimatedCostUsd: 0.003 }
    };
    if (request.structuredOutputSchema) {
      response.structuredData = { mocked: true, schemaId: request.taskId };
    }
    return { success: true, response };
  }
}
