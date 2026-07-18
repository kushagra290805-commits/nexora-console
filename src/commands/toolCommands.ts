import { toolManager } from '../tools/toolManager';
import { useToolStore } from '../stores/toolStore';
import type { ToolRequest } from '../tools/toolRequest';

export const toolCommands = {
  executeTool: async (toolId: string, payload: any, source: ToolRequest['source'] = 'UI') => {
    return await toolManager.execute(toolId, payload, source);
  },

  cancelTool: (executionId: string) => {
    useToolStore.getState().updateExecutionState(executionId, 'Cancelled');
  },

  retryTool: async (executionId: string) => {
    const history = useToolStore.getState().history;
    const entry = history.find(h => h.execution.request.id === executionId);
    if (!entry) return { success: false, errors: ['Execution history not found'] };

    return await toolManager.execute(
      entry.execution.request.toolId, 
      entry.execution.request.payload, 
      entry.execution.request.source
    );
  }
};
