import { TOOL_REGISTRY } from './registry/toolRegistry';
import { 
  MockBuilderTool, MockRuntimeTool, MockPreviewTool, MockVersionControlTool 
} from './implementations/mockTools';

// Register foundational capabilities
TOOL_REGISTRY.register(new MockBuilderTool());
TOOL_REGISTRY.register(new MockRuntimeTool());
TOOL_REGISTRY.register(new MockPreviewTool());
TOOL_REGISTRY.register(new MockVersionControlTool());

export * from './toolContext';
export * from './toolRequest';
export * from './toolResult';
export * from './toolExecution';
export * from './toolRouter';
export * from './toolManager';
export * from './contextBuilder';
