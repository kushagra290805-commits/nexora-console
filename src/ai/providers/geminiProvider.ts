import type { IAIProvider } from './aiProvider';
import type { AIRequest } from '../aiRequest';
import type { AIResult, AIResponse } from '../aiResult';
import type { AISession } from '../aiSession';

export class GeminiProvider implements IAIProvider {
  async execute(session: AISession, request: AIRequest): Promise<AIResult> {
    session.log('Routing to Google Gemini...');
    // Mock simulation for foundation phase
    const response: AIResponse = {
      text: `Mocked Gemini response for task ${request.taskId}`,
      usage: { promptTokens: 12, completionTokens: 18, totalTokens: 30, estimatedCostUsd: 0.001 }
    };
    if (request.structuredOutputSchema) {
      response.structuredData = { mocked: true, schemaId: request.taskId };
    }
    return { success: true, response };
  }
}
