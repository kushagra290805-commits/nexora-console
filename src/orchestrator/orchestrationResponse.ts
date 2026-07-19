export interface OrchestrationResponse {
  finalResult: any; // The aggregated final output (e.g. Deployment Package + Code)
  executionLog: Array<{ phase: string; status: string; durationMs: number }>;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
