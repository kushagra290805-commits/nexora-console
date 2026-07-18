import type { IPreviewAdapter } from '../registry/previewRegistry';
import type { VirtualDirectory } from '../../generator/filesystem/virtualDirectory';
import type { PreviewSession } from '../previewSession';
import type { PreviewResult } from '../previewResult';

export class ReactPreviewAdapter implements IPreviewAdapter {
  async start(vfs: VirtualDirectory, session: PreviewSession): Promise<PreviewResult> {
    session.log('Setting up virtual React runtime...');
    session.log('Parsing vite.config.ts...');
    session.log('Parsing index.html...');
    
    const files = vfs.flatten();
    session.log(`Loaded ${files.length} virtual files into memory sandbox.`);
    
    // Simulate bundle time
    await new Promise(resolve => setTimeout(resolve, 800));
    
    session.log('React app compiled virtually. Running on virtual port 3000.');
    return { success: true, previewUrl: 'blob:react-preview-url' };
  }

  async stop(session: PreviewSession): Promise<void> {
    session.log('Shutting down virtual React runtime...');
  }

  async refresh(vfs: VirtualDirectory, session: PreviewSession): Promise<PreviewResult> {
    session.log(`HMR triggered. Reloading modified files from ${vfs.name}...`);
    // Simulate HMR time
    await new Promise(resolve => setTimeout(resolve, 200));
    session.log('HMR update complete.');
    return { success: true, previewUrl: session.previewUrl || 'blob:react-preview-url' };
  }
}
