import type { VirtualDirectory } from '../generator/filesystem/virtualDirectory';

export interface VersionControlContext {
  workspaceId: string;
  projectId: string;
  providerType: string;
  virtualRoot?: VirtualDirectory;
}
