import type { ToolContext } from './toolContext';

export interface ToolRequest<T = any> {
  id: string;
  toolId: string;
  payload: T;
  context: ToolContext;
  source: 'UI' | 'AI' | 'IDE' | 'Plugin' | 'Workflow';
}
