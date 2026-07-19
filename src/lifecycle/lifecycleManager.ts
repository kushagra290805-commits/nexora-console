import type { LifecycleRequest } from './lifecycleRequest';
import type { LifecycleResult } from './lifecycleResult';
import { LifecycleSession } from './lifecycleSession';
import { projectStateEngine } from './projectStateEngine';
import type { ProjectState } from './projectStateEngine';
import { workflowStateEngine } from './workflowStateEngine';
import { milestoneEngine } from './milestoneEngine';
import { deadlineEngine } from './deadlineEngine';
import { riskEngine } from './riskEngine';
import { useLifecycleStore } from '../stores/lifecycleStore';
import { 
  emitProjectStarted,
  emitProjectStateChanged,
  emitMilestoneCompleted,
  emitProjectArchived,
  emitProjectCancelled
} from '../events/workspaceEvents';

export class LifecycleManager {
  public async handleRequest(request: LifecycleRequest): Promise<LifecycleResult> {
    const session = new LifecycleSession(request.context.projectId);
    useLifecycleStore.getState().setActiveSession(session.id);
    
    const startTime = Date.now();

    try {
      let resultData: any;
      let actionId = `act-${Date.now()}`;
      const store = useLifecycleStore.getState();

      switch (request.action) {
        case 'StartProject':
          resultData = { projectId: request.context.projectId, state: 'Lead' };
          store.updateProjectState(request.context.projectId, 'Lead');
          emitProjectStarted({ sessionId: session.id, projectId: request.context.projectId });
          break;

        case 'TransitionState':
          const currentState = store.getProjectState(request.context.projectId) || 'Lead';
          const nextState: ProjectState = request.payload.nextState;
          
          projectStateEngine.validateTransition(currentState, nextState);
          
          // Check for workflow overrides/blocks
          const evaluatedState = workflowStateEngine.evaluateState(currentState, request.payload.conditions || {});
          if (evaluatedState === 'BLOCKED') {
            throw new Error(`Cannot transition: Project workflow is blocked.`);
          }

          resultData = { projectId: request.context.projectId, previousState: currentState, nextState };
          store.updateProjectState(request.context.projectId, nextState);
          emitProjectStateChanged({ sessionId: session.id, projectId: request.context.projectId, previousState: currentState, newState: nextState });
          break;

        case 'CompleteMilestone':
          const currentMilestones = store.getMilestones(request.context.projectId);
          const updatedMilestones = milestoneEngine.completeMilestone(request.payload.milestoneId, currentMilestones);
          store.updateMilestones(request.context.projectId, updatedMilestones);
          
          resultData = { 
            milestoneId: request.payload.milestoneId, 
            percentage: milestoneEngine.getCompletionPercentage(updatedMilestones) 
          };
          emitMilestoneCompleted({ sessionId: session.id, milestoneId: request.payload.milestoneId });
          break;

        case 'ArchiveProject':
          const arcState = store.getProjectState(request.context.projectId) || 'Lead';
          projectStateEngine.validateTransition(arcState, 'Archived');
          store.updateProjectState(request.context.projectId, 'Archived');
          resultData = { projectId: request.context.projectId, state: 'Archived' };
          emitProjectArchived({ sessionId: session.id, projectId: request.context.projectId });
          break;

        case 'CancelProject':
          const canState = store.getProjectState(request.context.projectId) || 'Lead';
          projectStateEngine.validateTransition(canState, 'Cancelled');
          store.updateProjectState(request.context.projectId, 'Cancelled');
          resultData = { projectId: request.context.projectId, state: 'Cancelled' };
          emitProjectCancelled({ sessionId: session.id, projectId: request.context.projectId });
          break;

        default:
          throw new Error(`Unsupported action: ${request.action}`);
      }

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        actionId,
        success: true,
        data: resultData,
        diagnostics: { warnings: [], errors: [] }
      };

      store.completeSession(session.id, response);

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useLifecycleStore.getState().failSession(session.id, e.message);
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }

  // Helper method for diagnostics/cron
  public runDiagnostics(projectId: string): string[] {
    const store = useLifecycleStore.getState();
    const state = store.getProjectState(projectId) || 'Lead';
    const milestones = store.getMilestones(projectId);
    const deadlines = store.getDeadlines(projectId);
    
    const deadlineCheck = deadlineEngine.checkDeadlines(deadlines);
    
    const riskState = {
      overdueDeadlines: deadlineCheck.overdue.length,
      blockedMilestones: milestones.filter(m => m.status === 'Blocked').length,
      missingApprovals: state === 'Review' // Mock condition
    };

    return riskEngine.detectRisks(riskState);
  }
}

export const lifecycleManager = new LifecycleManager();
