export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

export interface AIResponse {
  text: string;
  structuredData?: any;
  usage: TokenUsage;
}

export interface AIResult {
  success: boolean;
  response?: AIResponse;
  errors?: string[];
}
