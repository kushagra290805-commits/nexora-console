import type { AIContext } from './aiContext';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBuilderStore } from '../stores/builderStore';
import { useVersionControlStore } from '../stores/versionControlStore';
import { useRuntimeStore } from '../stores/runtimeStore';

export class ContextBuilder {
  public buildContext(): AIContext {
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId || 'unknown';
    const builderManifest = useBuilderStore.getState().activeManifest;
    const document = useBuilderStore.getState().activeDocument;
    
    const vcStatus = useVersionControlStore.getState().status;
    const runtimeSession = useRuntimeStore.getState().sessions[workspaceId];

    return {
      workspaceId,
      projectArchitecture: builderManifest?.architecture,
      builderDocument: document,
      capabilityGraph: builderManifest?.capabilities,
      projectManifest: builderManifest,
      versionControlState: vcStatus,
      runtimeStatus: runtimeSession ? {
        state: runtimeSession.state,
        health: runtimeSession.healthStatus
      } : undefined
    };
  }
}

export const contextBuilder = new ContextBuilder();
