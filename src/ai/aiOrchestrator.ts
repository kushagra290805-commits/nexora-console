import type { AIRequest } from './aiRequest';
import type { AIResult } from './aiResult';
import { AISession } from './aiSession';
import { PROVIDER_REGISTRY } from './registry/providerRegistry';
import { useAIStore } from '../stores/aiStore';
import { taskPlanner } from './taskPlanner';
import { contextBuilder } from './contextBuilder';
import { emitAIStarted, emitAICompleted, emitAIFailed } from '../events/workspaceEvents';

export class AIOrchestrator {
  private activeSessions = new Map<string, AISession>();

  public planTasks(userRequest: string) {
    const context = contextBuilder.buildContext();
    return taskPlanner.plan(userRequest, context);
  }

  public async executeTask(request: AIRequest): Promise<AIResult> {
    const providerName = useAIStore.getState().activeProvider;
    const provider = PROVIDER_REGISTRY.get(providerName);

    if (!provider) {
      const errorMsg = `Provider not found or not registered: ${providerName}`;
      emitAIFailed({ taskId: request.taskId, error: errorMsg });
      return { success: false, errors: [errorMsg] };
    }

    const session = new AISession(request);
    session.state = 'Executing';
    this.activeSessions.set(request.taskId, session);
    
    useAIStore.getState().addSession(session);
    emitAIStarted({ taskId: request.taskId, agentId: request.agentId, provider: providerName });

    try {
      const result = await provider.execute(session, request);
      
      if (result.success && result.response) {
        session.state = 'Completed';
        session.endTime = Date.now();
        useAIStore.getState().updateSessionState(request.taskId, 'Completed');
        useAIStore.getState().recordUsage(result.response.usage);
        useAIStore.getState().addToHistory({ request, response: result.response });
        
        emitAICompleted({ taskId: request.taskId, usage: result.response.usage });
      } else {
        session.state = 'Failed';
        session.endTime = Date.now();
        useAIStore.getState().updateSessionState(request.taskId, 'Failed');
        emitAIFailed({ taskId: request.taskId, errors: result.errors });
      }

      this.activeSessions.delete(request.taskId);
      return result;
    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useAIStore.getState().updateSessionState(request.taskId, 'Failed');
      emitAIFailed({ taskId: request.taskId, error: e.message });
      this.activeSessions.delete(request.taskId);
      return { success: false, errors: [e.message] };
    }
  }
}

export const aiOrchestrator = new AIOrchestrator();
