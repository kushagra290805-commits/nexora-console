import type { IDEContext } from './ideContext';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBuilderStore } from '../stores/builderStore';
import { useRuntimeStore } from '../stores/runtimeStore';
import { useVersionControlStore } from '../stores/versionControlStore';
import { usePreviewStore } from '../stores/previewStore';

export class IDEContextBuilder {
  public buildContext(): IDEContext {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const projectId = useWorkspaceStore.getState().state?.config?.projectId || 'unknown';
    const builderDocumentId = useBuilderStore.getState().activeDocument?.id;
    
    const runtimeSession = useRuntimeStore.getState().sessions[workspaceId];
    const runtimeState = runtimeSession?.state;
    
    const vcStatus = useVersionControlStore.getState().status;
    const vcsCurrentBranch = vcStatus?.currentBranch;

    const previewUrl = usePreviewStore.getState().previewUrl;

    return {
      workspaceId,
      projectId,
      builderDocumentId,
      runtimeState,
      vcsCurrentBranch,
      previewUrl
    };
  }
}

export const ideContextBuilder = new IDEContextBuilder();
