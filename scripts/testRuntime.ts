import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { useBuilderStore } from '../src/stores/builderStore';
import { runtimeCommands } from '../src/commands/runtimeCommands';
import { useRuntimeStore } from '../src/stores/runtimeStore';
import '../src/runtime/index'; // Init registry

async function testRuntime() {
  console.log('\n=== Testing Workspace Runtime Foundation ===');
  
  useWorkspaceStore.setState({
    activeWorkspaceId: 'ws-rt-1',
    state: {
      status: 'online',
      runtime: { hasUnsavedChanges: false },
      config: { projectId: 'project-rt-1', sessionId: 'session-rt-1' }
    }
  } as any);

  useBuilderStore.setState({
    activeManifest: {
      metadata: { id: 'manifest-001', name: 'Mock Project', description: '', createdAt: '', updatedAt: '' },
      architecture: { frontendFramework: 'nextjs' },
      builderVersion: '1.0',
      schemaVersion: '1.0'
    }
  } as any);

  console.log('1. Starting Runtime (Next.js)...');
  await runtimeCommands.startRuntime();
  
  const sessions = useRuntimeStore.getState().sessions;
  const session = Object.values(sessions)[0];
  
  console.log(`State: ${session?.state}`);
  console.log(`Port Allocated: ${session?.port}`);
  console.log(`Process ID: ${session?.processId}`);
  
  console.log('2. Checking Health...');
  await runtimeCommands.healthCheck();
  console.log(`Is Alive: ${session?.healthStatus?.isAlive}`);
  console.log(`Is Framework Ready: ${session?.healthStatus?.isFrameworkReady}`);

  console.log('3. Restarting Runtime...');
  await runtimeCommands.restartRuntime();
  console.log(`State after restart: ${Object.values(useRuntimeStore.getState().sessions)[0]?.state}`);

  console.log('4. Stopping Runtime...');
  await runtimeCommands.stopRuntime();
  console.log(`State after stop: ${Object.values(useRuntimeStore.getState().sessions)[0]?.state}`);
  
  // Clean up
  console.log(`Total sessions in store: ${Object.keys(useRuntimeStore.getState().sessions).length}`);
}

testRuntime();
