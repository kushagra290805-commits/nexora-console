import type { OrchestrationContext } from './orchestrationContext';

export interface OrchestrationRequest {
  id: string;
  context: OrchestrationContext;
  phasesToRun?: string[]; // If undefined, run all
  phasesToSkip?: string[];
  resumeFromPhase?: string;
}
