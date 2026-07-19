import type { CollaborationRequest } from './collaborationRequest';
import type { CollaborationResult } from './collaborationResult';
import { CollaborationSession } from './collaborationSession';
import { reviewEngine } from './reviewEngine';
import { commentEngine } from './commentEngine';
import { approvalEngine } from './approvalEngine';
import { changeRequestEngine } from './changeRequestEngine';
import { assetUploadEngine } from './assetUploadEngine';
import { versionComparisonEngine } from './versionComparisonEngine';
import { activityTimeline } from './activityTimeline';
import { notificationEngine } from './notificationEngine';

import { useCollaborationStore } from '../stores/collaborationStore';
import { 
  emitReviewStarted,
  emitCommentAdded,
  emitItemApproved,
  emitItemRejected,
  emitChangesRequested,
  emitFileUploaded
} from '../events/workspaceEvents';

export class CollaborationManager {
  public async handleRequest(request: CollaborationRequest): Promise<CollaborationResult> {
    const session = new CollaborationSession(request.context.workspaceId);
    useCollaborationStore.getState().setActiveSession(session.id);
    
    const startTime = Date.now();

    try {
      let resultData: any;
      let actionId = `act-${Date.now()}`;

      switch (request.action) {
        case 'StartReview':
          resultData = reviewEngine.startReview(request.context, request.payload.targetType, request.payload.targetId);
          emitReviewStarted({ sessionId: session.id, reviewId: resultData.id });
          notificationEngine.notify('Review Requested', { reviewId: resultData.id });
          break;

        case 'AddComment':
          resultData = commentEngine.addComment(request.context, request.payload.targetId, request.payload.content, request.payload.priority);
          emitCommentAdded({ sessionId: session.id, commentId: resultData.id });
          notificationEngine.notify('Comment Added', { commentId: resultData.id });
          break;

        case 'Approve':
          resultData = approvalEngine.approve(request.context, request.payload.targetId);
          emitItemApproved({ sessionId: session.id, approvalId: resultData.id });
          notificationEngine.notify('Approval Needed/Completed', { approvalId: resultData.id });
          break;

        case 'Reject':
          resultData = approvalEngine.reject(request.context, request.payload.targetId, request.payload.reason);
          emitItemRejected({ sessionId: session.id, rejectionId: resultData.id });
          break;

        case 'RequestChanges':
          resultData = changeRequestEngine.requestChanges(request.context, request.payload.targetId, request.payload.description, request.payload.priority);
          emitChangesRequested({ sessionId: session.id, changeRequestId: resultData.id });
          notificationEngine.notify('Change Requested', { changeRequestId: resultData.id });
          break;

        case 'UploadAsset':
          resultData = assetUploadEngine.upload(request.context, request.payload.fileMetadata, request.payload.associatedItemId);
          emitFileUploaded({ sessionId: session.id, assetId: resultData.id });
          break;

        case 'CompareVersions':
          resultData = versionComparisonEngine.compare(request.payload.targetType, request.payload.baseVersionId, request.payload.targetVersionId);
          break;

        default:
          throw new Error(`Unsupported action: ${request.action}`);
      }

      activityTimeline.logEvent({
        action: request.action,
        userId: request.context.userId,
        projectId: request.context.projectId,
        data: resultData,
        timestamp: new Date().toISOString()
      });

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        actionId,
        success: true,
        data: resultData,
        diagnostics: { warnings: [], errors: [] }
      };

      useCollaborationStore.getState().completeSession(session.id, response);

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useCollaborationStore.getState().failSession(session.id, e.message);
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const collaborationManager = new CollaborationManager();
