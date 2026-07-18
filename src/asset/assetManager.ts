import type { AssetRequest } from './assetRequest';
import type { AssetResult } from './assetResult';
import { AssetSession } from './assetSession';
import { assetPlanner } from './assetPlanner';
import { useAssetLibraryStore } from '../stores/assetLibraryStore';
import { 
  emitAssetPlanningStarted, 
  emitAssetPlanningCompleted,
  emitAssetPlanningFailed
} from '../events/workspaceEvents';

export class AssetManager {
  public async planAssets(request: AssetRequest): Promise<AssetResult> {
    const session = new AssetSession(request.context.workspaceId);
    session.state = 'Planning';
    
    useAssetLibraryStore.getState().setActiveSession(session);
    emitAssetPlanningStarted({ sessionId: session.id, workspaceId: request.context.workspaceId });
    
    const startTime = Date.now();

    try {
      if (!request.context.projectIntelligence || !request.context.brandIdentity) {
        throw new Error('Asset planning requires active Project Intelligence and Brand Identity context.');
      }

      const plannedAssets = assetPlanner.plan(request.context, request.requestedSections);
      
      const response = {
        plannedAssets,
        diagnostics: { warnings: [] as string[], errors: [] as string[] }
      };

      if (plannedAssets.length === 0) {
        response.diagnostics.warnings.push('No assets were planned. Check requested sections.');
      }

      session.state = 'Completed';
      session.endTime = Date.now();
      
      useAssetLibraryStore.getState().addPlannedAssets(plannedAssets);
      emitAssetPlanningCompleted({ sessionId: session.id, plannedCount: plannedAssets.length });

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      emitAssetPlanningFailed({ sessionId: session.id, errors: [e.message] });
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const assetManager = new AssetManager();
