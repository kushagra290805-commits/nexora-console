import type { CollaborationContext } from './collaborationContext';
import { permissionEngine } from './permissionEngine';

export class ChangeRequestEngine {
  public requestChanges(context: CollaborationContext, targetId: string, description: string, priority: string): any {
    if (!permissionEngine.canPerform(context, 'Reject')) { // Typically only reviewers can request changes formally
      throw new Error('Permission denied: Cannot request changes.');
    }
    
    return {
      id: `cr-${Date.now()}`,
      targetId,
      description,
      priority,
      assignedDeveloper: null,
      dueDate: null,
      status: 'Pending',
      resolutionNotes: '',
      requestedBy: context.userId,
      timestamp: new Date().toISOString()
    };
  }
}

export const changeRequestEngine = new ChangeRequestEngine();
