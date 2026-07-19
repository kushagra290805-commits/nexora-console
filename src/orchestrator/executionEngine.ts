import type { PipelinePhase } from './pipelineRegistry';
import type { OrchestrationSession } from './orchestrationSession';
import { emitPhaseStarted, emitPhaseCompleted, emitGenerationFailed } from '../events/workspaceEvents';

export class ExecutionEngine {
  public async executePlan(plan: PipelinePhase[], session: OrchestrationSession): Promise<boolean> {
    for (const phase of plan) {
      if (session.state === 'Cancelled') {
        session.log('Execution cancelled.');
        return false;
      }

      session.currentPhase = phase.id;
      emitPhaseStarted({ sessionId: session.id, phaseId: phase.id });

      try {
        const result = await phase.execute(session.sharedContext);
        session.sharedContext.set(phase.id, result);
        session.completedPhases.push(phase.id);
        emitPhaseCompleted({ sessionId: session.id, phaseId: phase.id });
      } catch (e: any) {
        session.log(`Phase ${phase.id} failed: ${e.message}`);
        emitGenerationFailed({ sessionId: session.id, errors: [e.message] });
        session.state = 'Failed';
        return false;
      }
    }

    return true;
  }
}

export const executionEngine = new ExecutionEngine();
