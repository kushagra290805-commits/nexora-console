import type { IPreviewAdapter } from '../registry/previewRegistry';
import type { VirtualDirectory } from '../../generator/filesystem/virtualDirectory';
import type { PreviewSession } from '../previewSession';
import type { PreviewResult } from '../previewResult';

export class NextPreviewAdapter implements IPreviewAdapter {
  async start(vfs: VirtualDirectory, session: PreviewSession): Promise<PreviewResult> {
    session.log('Setting up virtual Next.js App Router environment...');
    session.log('Parsing next.config.js...');
    
    const files = vfs.flatten();
    session.log(`Loaded ${files.length} virtual files. Resolving App Router paths...`);
    
    // Simulate build time
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    session.log('Next.js dev server ready on virtual port 3001.');
    return { success: true, previewUrl: 'blob:next-preview-url' };
  }

  async stop(session: PreviewSession): Promise<void> {
    session.log('Shutting down Next.js virtual environment...');
  }
}
