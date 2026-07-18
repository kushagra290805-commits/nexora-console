import { runtimeManager } from '../runtime/runtimeManager';
import type { RuntimeContext } from '../runtime/runtimeContext';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBuilderStore } from '../stores/builderStore';
import { useVersionControlStore } from '../stores/versionControlStore';

const getContext = (): RuntimeContext | null => {
  const workspaceState = useWorkspaceStore.getState().state;
  const activeWorkspaceId = useWorkspaceStore.getState().activeWorkspaceId;
  const architecture = useBuilderStore.getState().activeManifest?.architecture;
  const vcHistory = useVersionControlStore.getState().commitHistory;
  const vcStatus = useVersionControlStore.getState().status;
  
  if (!workspaceState?.config || !activeWorkspaceId || !architecture) return null;

  return {
    workspaceId: activeWorkspaceId,
    projectId: workspaceState.config.projectId,
    framework: architecture.frontendFramework || 'react',
    envVars: { NODE_ENV: 'development' },
    workingDirectory: `/workspace/${activeWorkspaceId}`,
    commitId: vcHistory.length > 0 ? vcHistory[0].id : undefined,
    branch: vcStatus?.currentBranch,
    workspaceVersion: '1.0'
  };
};

export const runtimeCommands = {
  startRuntime: async () => {
    const ctx = getContext();
    if (!ctx) return;
    await runtimeManager.start(ctx);
  },
  
  stopRuntime: async () => {
    const ctx = getContext();
    if (!ctx) return;
    await runtimeManager.stop(ctx.workspaceId);
  },
  
  restartRuntime: async () => {
    const ctx = getContext();
    if (!ctx) return;
    await runtimeManager.restart(ctx.workspaceId);
  },
  
  healthCheck: async () => {
    const ctx = getContext();
    if (!ctx) return;
    await runtimeManager.checkHealth(ctx.workspaceId);
  }
};
