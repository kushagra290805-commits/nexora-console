import type { ToolContext } from './toolContext';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBuilderStore } from '../stores/builderStore';
import { useRuntimeStore } from '../stores/runtimeStore';
import { usePreviewStore } from '../stores/previewStore';
import { useVersionControlStore } from '../stores/versionControlStore';

export class ToolContextBuilder {
  public buildContext(): ToolContext {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    
    // Evaluate precise capability metrics
    const builderHasDocument = !!useBuilderStore.getState().activeDocument;
    
    const runtimeSession = useRuntimeStore.getState().sessions[workspaceId];
    const runtimeIsRunning = runtimeSession?.state === 'Running';
    
    const previewStatus = usePreviewStore.getState().status;
    const previewIsRunning = previewStatus === 'Running';
    
    const vcStatus = useVersionControlStore.getState().status;
    const vcsHasRepository = vcStatus?.isInitialized === true;

    // Permissions would be fetched from auth store dynamically, stubbed for foundation
    const activePermissions = ['read:workspace', 'write:workspace', 'execute:runtime'];

    return {
      workspaceId,
      projectId,
      builderHasDocument,
      runtimeIsRunning,
      previewIsRunning,
      vcsHasRepository,
      activePermissions
    };
  }
}

export const toolContextBuilder = new ToolContextBuilder();
