import type { PreviewContext } from './previewContext';
import { PreviewSession } from './previewSession';
import type { PreviewResult } from './previewResult';
import { PREVIEW_REGISTRY } from './registry/previewRegistry';
import { usePreviewStore } from '../stores/previewStore';
import { 
  emitPreviewStarted, emitPreviewStopped, emitPreviewRefreshing, 
  emitPreviewReady, emitPreviewFailed, emitPreviewReloaded 
} from '../events/workspaceEvents';

export class PreviewRuntime {
  private activeSession: PreviewSession | null = null;

  public async start(context: PreviewContext): Promise<PreviewResult> {
    emitPreviewStarted({ id: context.id });
    usePreviewStore.getState().setStatus('Starting');

    this.activeSession = new PreviewSession(context);
    this.activeSession.state = 'Starting';

    const adapter = PREVIEW_REGISTRY.get(context.framework);
    if (!adapter) {
      const errorMsg = `No preview adapter found for framework: ${context.framework}`;
      this.activeSession.error(errorMsg);
      this.activeSession.state = 'Failed';
      usePreviewStore.getState().setStatus('Failed');
      emitPreviewFailed({ error: errorMsg });
      return { success: false, errors: [errorMsg] };
    }

    try {
      this.activeSession.log('Starting virtual runtime environment...');
      const result = await adapter.start(context.virtualRoot, this.activeSession);
      
      if (result.success) {
        this.activeSession.state = 'Running';
        this.activeSession.previewUrl = result.previewUrl || null;
        usePreviewStore.getState().setPreviewData(context.framework, result.previewUrl || '');
        usePreviewStore.getState().setStatus('Running');
        emitPreviewReady({ url: result.previewUrl });
      } else {
        this.activeSession.state = 'Failed';
        usePreviewStore.getState().setStatus('Failed');
        emitPreviewFailed({ errors: result.errors });
      }
      
      return result;
    } catch (e: any) {
      this.activeSession.error(e.message);
      this.activeSession.state = 'Failed';
      usePreviewStore.getState().setStatus('Failed');
      emitPreviewFailed({ error: e.message });
      return { success: false, errors: [e.message] };
    }
  }

  public async stop(): Promise<void> {
    if (!this.activeSession) return;
    
    emitPreviewStopped({ id: this.activeSession.context.id });
    
    const adapter = PREVIEW_REGISTRY.get(this.activeSession.context.framework);
    if (adapter && adapter.stop) {
      await adapter.stop(this.activeSession);
    }
    
    this.activeSession.state = 'Stopped';
    this.activeSession = null;
    
    usePreviewStore.getState().setStatus('Stopped');
    usePreviewStore.getState().setPreviewData('', '');
  }

  public async refresh(context: PreviewContext): Promise<PreviewResult> {
    if (!this.activeSession || this.activeSession.context.framework !== context.framework) {
      return this.start(context);
    }

    emitPreviewRefreshing({ id: context.id });
    usePreviewStore.getState().setStatus('Refreshing');
    this.activeSession.state = 'Refreshing';
    this.activeSession.context = context; // Update with new VFS

    const adapter = PREVIEW_REGISTRY.get(context.framework);
    if (adapter && adapter.refresh) {
      try {
        const result = await adapter.refresh(context.virtualRoot, this.activeSession);
        
        if (result.success) {
          this.activeSession.state = 'Running';
          usePreviewStore.getState().setStatus('Running');
          emitPreviewReloaded({ url: result.previewUrl });
        } else {
          this.activeSession.state = 'Failed';
          usePreviewStore.getState().setStatus('Failed');
          emitPreviewFailed({ errors: result.errors });
        }
        
        return result;
      } catch (e: any) {
        this.activeSession.error(e.message);
        this.activeSession.state = 'Failed';
        usePreviewStore.getState().setStatus('Failed');
        emitPreviewFailed({ error: e.message });
        return { success: false, errors: [e.message] };
      }
    } else {
      // Fallback to full restart if refresh not supported
      await this.stop();
      return this.start(context);
    }
  }

  public getSession(): PreviewSession | null {
    return this.activeSession;
  }
}

export const previewRuntime = new PreviewRuntime();
