import type { AIRequest } from '../aiRequest';
import type { AIResult } from '../aiResult';
import type { AISession } from '../aiSession';

export interface IAIProvider {
  execute(session: AISession, request: AIRequest): Promise<AIResult>;
  stream?(session: AISession, request: AIRequest, onChunk: (chunk: string) => void): Promise<AIResult>;
}
