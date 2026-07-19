import { PIPELINE_REGISTRY } from './pipelineRegistry';
import type { PipelinePhase } from './pipelineRegistry';

export class ExecutionPlanner {
  public plan(phasesToRun?: string[], phasesToSkip?: string[], resumeFromPhase?: string): PipelinePhase[] {
    const allPhases = PIPELINE_REGISTRY.list();
    
    // Sort topologically based on dependencies (mocked here as simple ordered array for Phase 10U)
    // A real implementation would build a DAG and sort it.
    
    let plan = allPhases;

    if (phasesToRun && phasesToRun.length > 0) {
      plan = plan.filter(p => phasesToRun.includes(p.id));
    }

    if (phasesToSkip && phasesToSkip.length > 0) {
      plan = plan.filter(p => !phasesToSkip.includes(p.id));
    }

    if (resumeFromPhase) {
      const idx = plan.findIndex(p => p.id === resumeFromPhase);
      if (idx !== -1) {
        plan = plan.slice(idx);
      }
    }

    return plan;
  }
}

export const executionPlanner = new ExecutionPlanner();
