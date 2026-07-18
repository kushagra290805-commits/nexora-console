import type { AIContext } from './aiContext';

export interface AIRequest {
  id: string;
  taskId: string;
  agentId: string;
  prompt: string;
  systemPrompt?: string;
  context: AIContext;
  structuredOutputSchema?: any;
  stream?: boolean;
}
