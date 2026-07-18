import type { IDESession } from './ideSession';
import type { IDERequest } from './ideRequest';
import { IDE_REGISTRY } from './registry/ideRegistry';

export class WorkspaceSync {
  public async syncFiles(session: IDESession, request: IDERequest) {
    const provider = IDE_REGISTRY.get(session.providerId);
    if (!provider) return { success: false, errors: ['Provider not found'] };

    session.state = 'Synchronizing';
    const result = await provider.syncFiles(session, request);
    
    if (result.success && result.response) {
      session.state = 'Connected';
      session.lastSyncAt = result.response.syncTimestamp || Date.now();
    } else {
      session.state = 'Failed';
    }
    
    return result;
  }

  public async syncDiagnostics(session: IDESession, request: IDERequest) {
    const provider = IDE_REGISTRY.get(session.providerId);
    if (!provider) return { success: false, errors: ['Provider not found'] };

    return await provider.syncDiagnostics(session, request);
  }
}

export const workspaceSync = new WorkspaceSync();
