import type { ITool } from '../registry/toolRegistry';
import type { ToolRequest } from '../toolRequest';
import type { ToolResult } from '../toolResult';
import type { ToolExecution } from '../toolExecution';

export class MockBuilderTool implements ITool {
  id = 'builder.createComponent';
  name = 'Create Component';
  category = 'Builder' as const;
  requirements = { requiresBuilderDocument: true, requiredPermissions: ['write:workspace'] };

  async execute(execution: ToolExecution, _request: ToolRequest): Promise<ToolResult> {
    execution.log('Creating component in Document via Tool Execution Layer');
    return { success: true, status: 'Completed', durationMs: 10, updatedResources: ['canvas'] };
  }
}

export class MockRuntimeTool implements ITool {
  id = 'runtime.start';
  name = 'Start Runtime';
  category = 'Runtime' as const;
  requirements = { requiredPermissions: ['execute:runtime'] };

  async execute(execution: ToolExecution, _request: ToolRequest): Promise<ToolResult> {
    execution.log('Starting Workspace Runtime...');
    return { success: true, status: 'Completed', durationMs: 50 };
  }
}

export class MockPreviewTool implements ITool {
  id = 'preview.refresh';
  name = 'Refresh Preview';
  category = 'Preview' as const;
  requirements = { requiresPreview: true, requiredPermissions: ['read:workspace'] };

  async execute(execution: ToolExecution, _request: ToolRequest): Promise<ToolResult> {
    execution.log('Refreshing active preview...');
    return { success: true, status: 'Completed', durationMs: 15 };
  }
}

export class MockVersionControlTool implements ITool {
  id = 'vcs.commit';
  name = 'Commit Changes';
  category = 'VersionControl' as const;
  requirements = { requiresRepository: true, requiredPermissions: ['write:workspace'] };

  async execute(execution: ToolExecution, _request: ToolRequest): Promise<ToolResult> {
    execution.log('Committing Workspace VFS changes...');
    return { success: true, status: 'Completed', durationMs: 100, updatedResources: ['git'] };
  }
}
