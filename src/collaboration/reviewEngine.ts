import type { CollaborationContext } from './collaborationContext';
import { permissionEngine } from './permissionEngine';

export class ReviewEngine {
  public startReview(context: CollaborationContext, targetType: string, targetId: string): any {
    if (!permissionEngine.canPerform(context, 'Review')) {
      throw new Error('Permission denied: Cannot start review.');
    }
    
    return {
      id: `rev-${Date.now()}`,
      targetType,
      targetId,
      status: 'In Progress',
      createdBy: context.userId,
      createdAt: new Date().toISOString()
    };
  }
}

export const reviewEngine = new ReviewEngine();
