import type { PreviewContext } from './previewContext';
import { PreviewSession } from './previewSession';
import type { PreviewResult } from './previewResult';
import { usePreviewStore } from '../stores/previewStore';
import { runtimeManager, type RuntimeContext } from '../runtime';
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

    // Map to Runtime Context
    const runtimeCtx: RuntimeContext = {
      workspaceId: context.id,
      projectId: context.id,
      framework: context.framework,
      envVars: { NODE_ENV: 'development' },
      workingDirectory: `/virtual/${context.id}`,
    };

    try {
      this.activeSession.log('Starting virtual runtime environment via Workspace Runtime...');
      
      const result = await runtimeManager.start(runtimeCtx);
      
      if (result.success) {
        this.activeSession.state = 'Running';
        this.activeSession.previewUrl = result.url || `http://localhost:${result.port}`;
        usePreviewStore.getState().setPreviewData(context.framework, this.activeSession.previewUrl);
        usePreviewStore.getState().setStatus('Running');
        emitPreviewReady({ url: this.activeSession.previewUrl });
        
        return { success: true };
      } else {
        this.activeSession.state = 'Failed';
        usePreviewStore.getState().setStatus('Failed');
        emitPreviewFailed({ errors: result.errors });
        return { success: false, errors: result.errors };
      }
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
    
    await runtimeManager.stop(this.activeSession.context.id);
    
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
    this.activeSession.context = context;

    try {
      const result = await runtimeManager.restart(context.id);
      
      if (result.success) {
        this.activeSession.state = 'Running';
        usePreviewStore.getState().setStatus('Running');
        emitPreviewReloaded({ url: result.url || `http://localhost:${result.port}` });
        return { success: true };
      } else {
        this.activeSession.state = 'Failed';
        usePreviewStore.getState().setStatus('Failed');
        emitPreviewFailed({ errors: result.errors });
        return { success: false, errors: result.errors };
      }
    } catch (e: any) {
      this.activeSession.error(e.message);
      this.activeSession.state = 'Failed';
      usePreviewStore.getState().setStatus('Failed');
      emitPreviewFailed({ error: e.message });
      return { success: false, errors: [e.message] };
    }
  }

  public getSession(): PreviewSession | null {
    return this.activeSession;
  }
}

export const previewRuntime = new PreviewRuntime();
