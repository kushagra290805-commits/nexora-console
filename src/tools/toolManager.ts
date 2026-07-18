import type { ToolRequest } from './toolRequest';
import type { ToolResult } from './toolResult';
import { ToolExecution } from './toolExecution';
import { toolRouter } from './toolRouter';
import { toolContextBuilder } from './contextBuilder';
import { useToolStore } from '../stores/toolStore';
import { emitToolStarted, emitToolCompleted, emitToolFailed } from '../events/workspaceEvents';

export class ToolManager {
  public async execute(toolId: string, payload: any, source: ToolRequest['source']): Promise<ToolResult> {
    const request: ToolRequest = {
      id: `exec-${Date.now()}`,
      toolId,
      payload,
      source,
      context: toolContextBuilder.buildContext()
    };

    const execution = new ToolExecution(request);
    execution.state = 'Running';
    
    useToolStore.getState().addExecution(execution);
    emitToolStarted({ executionId: request.id, toolId, source });

    const result = await toolRouter.dispatch(execution, request);

    execution.endTime = Date.now();
    
    if (result.success) {
      execution.state = 'Completed';
      useToolStore.getState().updateExecutionState(request.id, 'Completed');
      useToolStore.getState().addToHistory({ execution, result });
      emitToolCompleted({ executionId: request.id, toolId, result });
    } else {
      execution.state = 'Failed';
      useToolStore.getState().updateExecutionState(request.id, 'Failed');
      useToolStore.getState().addToHistory({ execution, result });
      emitToolFailed({ executionId: request.id, toolId, errors: result.errors });
    }

    return result;
  }
}

export const toolManager = new ToolManager();
