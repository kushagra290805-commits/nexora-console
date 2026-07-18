import { TOOL_REGISTRY } from './registry/toolRegistry';
import type { ToolRequest } from './toolRequest';
import type { ToolResult } from './toolResult';
import type { ToolExecution } from './toolExecution';

export class ToolRouter {
  
  public validateCapabilities(request: ToolRequest): string[] {
    const tool = TOOL_REGISTRY.get(request.toolId);
    if (!tool) return [`Tool not found: ${request.toolId}`];

    const errors: string[] = [];
    const ctx = request.context;
    const reqs = tool.requirements;

    if (reqs.requiresBuilderDocument && !ctx.builderHasDocument) {
      errors.push(`Tool requires an active Builder Document.`);
    }
    if (reqs.requiresRuntime && !ctx.runtimeIsRunning) {
      errors.push(`Tool requires an active Workspace Runtime.`);
    }
    if (reqs.requiresPreview && !ctx.previewIsRunning) {
      errors.push(`Tool requires an active Preview.`);
    }
    if (reqs.requiresRepository && !ctx.vcsHasRepository) {
      errors.push(`Tool requires an initialized Version Control repository.`);
    }

    if (reqs.requiredPermissions && reqs.requiredPermissions.length > 0) {
      for (const perm of reqs.requiredPermissions) {
        if (!ctx.activePermissions.includes(perm)) {
          errors.push(`Missing required permission: ${perm}`);
        }
      }
    }

    return errors;
  }

  public async dispatch(execution: ToolExecution, request: ToolRequest): Promise<ToolResult> {
    const tool = TOOL_REGISTRY.get(request.toolId);
    if (!tool) {
      return { success: false, status: 'Failed', durationMs: 0, errors: [`Tool not found: ${request.toolId}`] };
    }

    const validationErrors = this.validateCapabilities(request);
    if (validationErrors.length > 0) {
      return { success: false, status: 'Failed', durationMs: 0, errors: validationErrors };
    }

    try {
      execution.log(`Dispatching execution to ${tool.name}...`);
      const result = await tool.execute(execution, request);
      return result;
    } catch (e: any) {
      return { success: false, status: 'Failed', durationMs: Date.now() - execution.startTime, errors: [e.message] };
    }
  }
}

export const toolRouter = new ToolRouter();
