import type { OrchestrationSession } from './orchestrationSession';
import { executionPlanner } from './executionPlanner';
import { executionEngine } from './executionEngine';
import { resultAggregator } from './resultAggregator';

export class WorkflowEngine {
  public async runWorkflow(
    session: OrchestrationSession, 
    phasesToRun?: string[], 
    phasesToSkip?: string[], 
    resumeFromPhase?: string
  ): Promise<any> {
    
    const plan = executionPlanner.plan(phasesToRun, phasesToSkip, resumeFromPhase);
    
    if (plan.length === 0) {
      throw new Error('No phases scheduled for execution.');
    }

    const success = await executionEngine.executePlan(plan, session);
    
    if (!success) {
      throw new Error(`Workflow execution failed at phase: ${session.currentPhase}`);
    }

    return resultAggregator.aggregate(session);
  }
}

export const workflowEngine = new WorkflowEngine();
