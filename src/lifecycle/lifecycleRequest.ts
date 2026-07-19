import type { LifecycleContext } from './lifecycleContext';

export interface LifecycleRequest {
  id: string;
  context: LifecycleContext;
  action: 'StartProject' | 'TransitionState' | 'CompleteMilestone' | 'ArchiveProject' | 'CancelProject';
  payload: any;
}
