import { VC_REGISTRY } from '../versionControl/registry/versionControlRegistry';
import { useVersionControlStore } from '../stores/versionControlStore';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBuilderStore } from '../stores/builderStore';
import { VersionControlSession } from '../versionControl/versionControlSession';
import { 
  emitRepositoryInitialized, emitRepositoryStatusChanged, 
  emitCommitCreated, emitBranchChanged, emitRepositoryRefreshed 
} from '../events/workspaceEvents';

const getSession = () => {
  const workspaceState = useWorkspaceStore.getState().state;
  const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId;
  if (!workspaceState?.config || !activeWorkspaceId) return null;

  return new VersionControlSession({
    workspaceId: activeWorkspaceId,
    projectId: workspaceState.config.projectId,
    providerType: 'git'
  });
};

const getProvider = () => VC_REGISTRY.get('git');

export const versionControlCommands = {
  initializeRepository: async () => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('initialize');
    const result = await provider.initializeRepository(session);
    
    if (result.success) {
      emitRepositoryInitialized({ workspaceId: session.context.workspaceId });
      await versionControlCommands.refreshRepositoryStatus();
    }
    useVersionControlStore.getState().setActiveOperation(null);
  },

  refreshRepositoryStatus: async () => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('refresh');
    const result = await provider.getRepositoryStatus(session);
    
    if (result.success && result.data) {
      useVersionControlStore.getState().setStatus(result.data);
      emitRepositoryStatusChanged({ workspaceId: session.context.workspaceId, isDirty: result.data.isDirty });
      emitRepositoryRefreshed({ workspaceId: session.context.workspaceId });
    }
    useVersionControlStore.getState().setActiveOperation(null);
  },

  stageChanges: async (paths: string[] = ['*']) => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('stage');
    await provider.stageChanges(session, paths);
    await versionControlCommands.refreshRepositoryStatus();
    useVersionControlStore.getState().setActiveOperation(null);
  },

  commitChanges: async (message: string) => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('commit');
    
    // Auto-stage all if none staged (convenience for demo)
    const statusResult = await provider.getRepositoryStatus(session);
    if (statusResult.data && statusResult.data.stagedFiles.length === 0 && statusResult.data.untrackedFiles.length > 0) {
       await provider.stageChanges(session, ['*']);
    }

    const manifest = useBuilderStore.getState().activeManifest;
    const meta = manifest ? {
      builderVersion: manifest.builderVersion,
      manifestVersion: manifest.schemaVersion,
      generationVersion: '1.0' // Mock version
    } : {};

    const result = await provider.commit(session, message, 'Builder User', meta);
    
    if (result.success && result.data) {
      emitCommitCreated({ workspaceId: session.context.workspaceId, commitId: result.data.id });
      
      const historyResult = await provider.viewHistory(session);
      if (historyResult.success && historyResult.data) {
        useVersionControlStore.getState().setCommitHistory(historyResult.data);
      }
      
      await versionControlCommands.refreshRepositoryStatus();
    }
    useVersionControlStore.getState().setActiveOperation(null);
  },

  createBranch: async (branchName: string) => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('branch');
    const result = await provider.createBranch(session, branchName);
    
    if (result.success) {
      emitBranchChanged({ workspaceId: session.context.workspaceId, branchName });
      await versionControlCommands.refreshRepositoryStatus();
    }
    useVersionControlStore.getState().setActiveOperation(null);
  },

  checkoutBranch: async (branchName: string) => {
    const session = getSession();
    const provider = getProvider();
    if (!session || !provider) return;

    useVersionControlStore.getState().setActiveOperation('checkout');
    const result = await provider.checkoutBranch(session, branchName);
    
    if (result.success) {
      emitBranchChanged({ workspaceId: session.context.workspaceId, branchName });
      await versionControlCommands.refreshRepositoryStatus();
    }
    useVersionControlStore.getState().setActiveOperation(null);
  }
};
