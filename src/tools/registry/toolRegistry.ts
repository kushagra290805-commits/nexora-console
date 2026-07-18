import type { ToolRequest } from '../toolRequest';
import type { ToolResult } from '../toolResult';
import type { ToolExecution } from '../toolExecution';

export interface ToolCapabilityRequirements {
  requiresBuilderDocument?: boolean;
  requiresRuntime?: boolean;
  requiresPreview?: boolean;
  requiresRepository?: boolean;
  requiredPermissions?: string[];
}

export interface ITool {
  id: string;
  name: string;
  category: 'Builder' | 'Generation' | 'Runtime' | 'Preview' | 'VersionControl' | 'Diagnostics';
  requirements: ToolCapabilityRequirements;
  
  execute(execution: ToolExecution, request: ToolRequest): Promise<ToolResult>;
}

class ToolRegistry {
  private tools = new Map<string, ITool>();

  register(tool: ITool) {
    this.tools.set(tool.id, tool);
  }

  get(id: string): ITool | undefined {
    return this.tools.get(id);
  }

  listByCategory(category: ITool['category']): ITool[] {
    return Array.from(this.tools.values()).filter(t => t.category === category);
  }
}

export const TOOL_REGISTRY = new ToolRegistry();
