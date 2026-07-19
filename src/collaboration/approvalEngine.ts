import type { CollaborationContext } from './collaborationContext';
import { permissionEngine } from './permissionEngine';

export class ApprovalEngine {
  public approve(context: CollaborationContext, targetId: string): any {
    if (!permissionEngine.canPerform(context, 'Approve')) {
      throw new Error('Permission denied: Cannot approve.');
    }
    
    return {
      id: `appr-${Date.now()}`,
      targetId,
      status: 'Approved',
      approvedBy: context.userId,
      timestamp: new Date().toISOString()
    };
  }

  public reject(context: CollaborationContext, targetId: string, reason: string): any {
    if (!permissionEngine.canPerform(context, 'Reject')) {
      throw new Error('Permission denied: Cannot reject.');
    }
    
    return {
      id: `rej-${Date.now()}`,
      targetId,
      status: 'Rejected',
      reason,
      rejectedBy: context.userId,
      timestamp: new Date().toISOString()
    };
  }
}

export const approvalEngine = new ApprovalEngine();
