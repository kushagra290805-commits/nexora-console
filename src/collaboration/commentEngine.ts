import type { CollaborationContext } from './collaborationContext';
import { permissionEngine } from './permissionEngine';

export class CommentEngine {
  public addComment(context: CollaborationContext, targetId: string, content: string, priority: 'Low' | 'Medium' | 'High' = 'Medium'): any {
    if (!permissionEngine.canPerform(context, 'Comment')) {
      throw new Error('Permission denied: Cannot add comment.');
    }
    
    return {
      id: `cmt-${Date.now()}`,
      targetId,
      author: context.userId,
      content,
      priority,
      status: 'Open',
      resolution: null,
      attachments: [],
      timestamp: new Date().toISOString()
    };
  }
}

export const commentEngine = new CommentEngine();
