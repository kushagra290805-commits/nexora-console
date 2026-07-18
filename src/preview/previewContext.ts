import type { VirtualDirectory } from '../generator/filesystem/virtualDirectory';

export type PreviewLifecycleState = 'Idle' | 'Preparing' | 'Starting' | 'Running' | 'Refreshing' | 'Stopped' | 'Failed';

export interface PreviewContext {
  id: string;
  framework: string;
  virtualRoot: VirtualDirectory;
}
