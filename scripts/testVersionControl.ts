import { useVersionControlStore } from '../src/stores/versionControlStore';
import { versionControlCommands } from '../src/commands/versionControlCommands';
import { useWorkspaceStore } from '../src/stores/workspaceStore';
import { useBuilderStore } from '../src/stores/builderStore';
import '../src/versionControl/index';

async function runTest() {
  console.log('\n=== Testing Version Control Foundation ===');
  
  useWorkspaceStore.setState({
    activeWorkspaceId: 'ws-123',
    state: {
      status: 'online',
      runtime: { hasUnsavedChanges: false },
      config: { projectId: 'project-456', sessionId: 'session-789' }
    }
  } as any);

  useBuilderStore.setState({
    activeManifest: {
      metadata: { id: 'manifest-001', name: 'Mock Project', description: '', createdAt: '', updatedAt: '' },
      architecture: { frontendFramework: 'react' },
      builderVersion: '1.0',
      schemaVersion: '1.0'
    }
  } as any);

  console.log('1. Initialize Repository...');
  await versionControlCommands.initializeRepository();
  const initStatus = useVersionControlStore.getState().status;
  console.log(`Initialized: ${initStatus?.isInitialized}, Branch: ${initStatus?.currentBranch}`);

  console.log('2. Check Dirty State...');
  // Since we haven't generated anything in this test VFS is empty, but status works
  console.log(`Is Dirty: ${initStatus?.isDirty}`);

  console.log('3. Create and Checkout Branch...');
  await versionControlCommands.createBranch('feature/header');
  const branchStatus = useVersionControlStore.getState().status;
  console.log(`New Branch: ${branchStatus?.currentBranch}`);

  console.log('4. Commit Changes...');
  // Force a dirty state internally for test by staging a fake file
  const provider = (await import('../src/versionControl/registry/versionControlRegistry')).VC_REGISTRY.get('git');
  const session: any = { log: () => {}, context: { workspaceId: 'ws-123', projectId: 'project-456', providerType: 'git' } };
  await provider?.stageChanges(session, ['mock-file.tsx']);
  
  await versionControlCommands.commitChanges('Initial mock commit for testing');
  
  const history = useVersionControlStore.getState().commitHistory;
  console.log(`Commit History Length: ${history.length}`);
  if (history.length > 0) {
    console.log(`Latest Commit ID: ${history[0].id}`);
    console.log(`Message: ${history[0].message}`);
    console.log(`Author: ${history[0].author}`);
    console.log(`Builder Version Meta: ${history[0].relatedBuilderVersion}`);
  }
}

runTest();
