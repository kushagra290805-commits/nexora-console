import { aiOrchestrator } from '../ai/aiOrchestrator';
import { useAIStore } from '../stores/aiStore';
import { PROVIDER_REGISTRY } from '../ai/registry/providerRegistry';
import { MODEL_REGISTRY } from '../ai/registry/modelRegistry';
import { emitAIProviderChanged, emitAIModelChanged } from '../events/workspaceEvents';

export const aiCommands = {
  executeAITask: async (userRequest: string) => {
    // 1. Plan the task
    const plans = aiOrchestrator.planTasks(userRequest);
    if (plans.length === 0) return { success: false, errors: ['No tasks planned'] };

    const task = plans[0]; // Take primary task for now
    
    // 2. Execute
    const request = {
      id: `req-${Date.now()}`,
      taskId: `task-${Date.now()}`,
      agentId: task.agentId,
      prompt: task.proposedPrompt,
      context: (await import('../ai/contextBuilder')).contextBuilder.buildContext()
    };
    
    return await aiOrchestrator.executeTask(request);
  },

  cancelAITask: (taskId: string) => {
    // Basic state update for foundation
    useAIStore.getState().updateSessionState(taskId, 'Cancelled');
  },

  switchProvider: (providerName: string) => {
    if (!PROVIDER_REGISTRY.get(providerName)) return false;
    useAIStore.getState().setActiveProvider(providerName);
    emitAIProviderChanged({ provider: providerName });
    return true;
  },

  switchModel: (modelId: string) => {
    if (!MODEL_REGISTRY.get(modelId)) return false;
    useAIStore.getState().setActiveModel(modelId);
    emitAIModelChanged({ modelId });
    return true;
  }
};
