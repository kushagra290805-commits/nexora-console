import type { CollaborationContext } from './collaborationContext';

export interface CollaborationRequest {
  id: string;
  context: CollaborationContext;
  action: 'StartReview' | 'AddComment' | 'Approve' | 'Reject' | 'RequestChanges' | 'UploadAsset' | 'CompareVersions';
  payload: any;
}
