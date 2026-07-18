import type { VirtualDirectory } from '../../generator/filesystem/virtualDirectory';
import type { PreviewSession } from '../previewSession';
import type { PreviewResult } from '../previewResult';

export interface IPreviewAdapter {
  start(vfs: VirtualDirectory, session: PreviewSession): Promise<PreviewResult>;
  stop?(session: PreviewSession): Promise<void>;
  refresh?(vfs: VirtualDirectory, session: PreviewSession): Promise<PreviewResult>;
}

class PreviewRegistry {
  private adapters: Map<string, IPreviewAdapter> = new Map();

  register(framework: string, adapter: IPreviewAdapter) {
    this.adapters.set(framework, adapter);
  }

  get(framework: string): IPreviewAdapter | undefined {
    return this.adapters.get(framework);
  }
}

export const PREVIEW_REGISTRY = new PreviewRegistry();
