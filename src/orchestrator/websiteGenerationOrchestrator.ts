import type { OrchestrationRequest } from './orchestrationRequest';
import type { OrchestrationResult } from './orchestrationResult';
import { OrchestrationSession } from './orchestrationSession';
import { workflowEngine } from './workflowEngine';
import { useOrchestrationStore } from '../stores/orchestrationStore';
import { 
  emitGenerationStarted, 
  emitGenerationCompleted,
  emitGenerationFailed
} from '../events/workspaceEvents';

export class WebsiteGenerationOrchestrator {
  public async generateWebsite(request: OrchestrationRequest): Promise<OrchestrationResult> {
    const session = new OrchestrationSession(request.context.workspaceId);
    session.state = 'Running';
    useOrchestrationStore.getState().setActiveJob(session.id);
    
    const startTime = Date.now();

    try {
      emitGenerationStarted({ sessionId: session.id, projectId: request.context.projectId });

      const finalResult = await workflowEngine.runWorkflow(
        session,
        request.phasesToRun,
        request.phasesToSkip,
        request.resumeFromPhase
      );

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        finalResult,
        executionLog: session.completedPhases.map(p => ({ phase: p, status: 'completed', durationMs: 0 })),
        diagnostics: { warnings: [], errors: [] }
      };

      useOrchestrationStore.getState().completeJob(session.id, response);
      emitGenerationCompleted({ sessionId: session.id, finalPackageId: finalResult?.id });

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useOrchestrationStore.getState().failJob(session.id, e.message);
      emitGenerationFailed({ sessionId: session.id, errors: [e.message] });
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const websiteGenerationOrchestrator = new WebsiteGenerationOrchestrator();
