import { toolCommands } from '../src/commands/toolCommands';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { useBuilderStore } from '../src/stores/builderStore';
import { useVersionControlStore } from '../src/stores/versionControlStore';
import { usePreviewStore } from '../src/stores/previewStore';
import { TOOL_REGISTRY } from '../src/tools/registry/toolRegistry';
import '../src/tools/index'; // Init registry

async function testTools() {
  console.log('\n=== Testing Capability & Tool Execution Framework ===');
  
  console.log(`Registered Tools: ${TOOL_REGISTRY.listByCategory('Builder').length + TOOL_REGISTRY.listByCategory('Runtime').length + TOOL_REGISTRY.listByCategory('Preview').length + TOOL_REGISTRY.listByCategory('VersionControl').length}`);

  console.log('\n1. Test Builder Tool Execution (Unsatisfied Capabilities)');
  // Context misses Document
  let result = await toolCommands.executeTool('builder.createComponent', { type: 'Button' }, 'AI');
  console.log(`Success: ${result.success}`);
  if (result.errors) console.log(`Errors: ${result.errors.join(', ')}`);

  console.log('\n2. Inject Mock Context & Re-execute Builder Tool');
  useBuilderStore.setState({ activeDocument: { id: 'doc-1', rootNodeId: 'root' } } as any);
  result = await toolCommands.executeTool('builder.createComponent', { type: 'Button' }, 'AI');
  console.log(`Success: ${result.success}`);
  console.log(`Status: ${result.status}`);

  console.log('\n3. Test Runtime Tool Execution (Satisfied Permissions)');
  result = await toolCommands.executeTool('runtime.start', {}, 'IDE');
  console.log(`Success: ${result.success}`);
  console.log(`Duration: ${result.durationMs}ms`);

  console.log('\n4. Test Version Control Tool Execution (Unsatisfied Repository)');
  result = await toolCommands.executeTool('vcs.commit', { message: 'feat: add button' }, 'Plugin');
  console.log(`Success: ${result.success}`);
  if (result.errors) console.log(`Errors: ${result.errors.join(', ')}`);

  console.log('\n5. Inject Mock Repository Context & Re-execute VCS Tool');
  useVersionControlStore.setState({ status: { isInitialized: true, currentBranch: 'main' } } as any);
  result = await toolCommands.executeTool('vcs.commit', { message: 'feat: add button' }, 'Plugin');
  console.log(`Success: ${result.success}`);
  console.log(`Updated Resources: ${result.updatedResources?.join(', ')}`);
}

testTools();
