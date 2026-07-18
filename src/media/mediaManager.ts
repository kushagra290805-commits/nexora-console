import type { MediaRequest } from './mediaRequest';
import type { MediaResult } from './mediaResult';
import { MediaSession } from './mediaSession';
import { generationEngine } from './generationEngine';
import { useMediaStore } from '../stores/mediaStore';
import { 
  emitMediaGenerationStarted, 
  emitMediaGenerated,
  emitMediaGenerationFailed 
} from '../events/workspaceEvents';

export class MediaManager {
  public async generateMedia(request: MediaRequest): Promise<MediaResult> {
    const session = new MediaSession(request.context.workspaceId);
    session.state = 'Generating';
    
    useMediaStore.getState().addActiveJob(session.id);
    emitMediaGenerationStarted({ sessionId: session.id, assetId: request.plannedAsset.id });
    
    const startTime = Date.now();

    try {
      if (!request.plannedAsset) {
        throw new Error('Media generation requires a valid planned asset.');
      }

      const result = await generationEngine.executeGeneration(session, request);

      if (!result.success || !result.response) {
        throw new Error(result.errors?.join(', ') || 'Unknown generation failure');
      }

      session.state = 'Completed';
      session.endTime = Date.now();
      
      useMediaStore.getState().completeJob(session.id, result.response);
      emitMediaGenerated({ sessionId: session.id, response: result.response });

      return result;

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useMediaStore.getState().failJob(session.id, e.message);
      emitMediaGenerationFailed({ sessionId: session.id, assetId: request.plannedAsset?.id, errors: [e.message] });
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const mediaManager = new MediaManager();
