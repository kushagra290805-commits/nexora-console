import type { CollaborationContext } from './collaborationContext';

export class PermissionEngine {
  public canPerform(context: CollaborationContext, action: 'Comment' | 'Review' | 'Approve' | 'Reject' | 'Upload' | 'Deploy'): boolean {
    const role = context.userRole;
    
    switch (action) {
      case 'Comment':
        return true; // Everyone can comment
      case 'Review':
        return role === 'Client' || role === 'Project Manager' || role === 'Administrator';
      case 'Approve':
      case 'Reject':
        return role === 'Client' || role === 'Project Manager' || role === 'Administrator';
      case 'Upload':
        return role === 'Client' || role === 'Designer' || role === 'Administrator';
      case 'Deploy':
        return role === 'Administrator' || role === 'Project Manager';
      default:
        return false;
    }
  }
}

export const permissionEngine = new PermissionEngine();
