import type { IRuntimeAdapter } from '../registry/runtimeRegistry';
import type { RuntimeSession } from '../runtimeSession';
import type { RuntimeResult, HealthStatus } from '../runtimeResult';

export class ReactRuntimeAdapter implements IRuntimeAdapter {
  async start(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Executing "npm run dev" (Vite)...');
    // Simulate Vite dev server startup
    await new Promise(resolve => setTimeout(resolve, 500));
    return { success: true, url: `http://localhost:${session.port}` };
  }

  async stop(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Terminating Vite dev server...');
    return { success: true };
  }

  async restart(session: RuntimeSession): Promise<RuntimeResult> {
    await this.stop(session);
    return this.start(session);
  }

  async healthCheck(_session: RuntimeSession): Promise<HealthStatus> {
    return {
      isAlive: true,
      isPortReachable: true,
      isProcessRunning: true,
      isFrameworkReady: true,
      lastChecked: new Date().toISOString()
    };
  }
}
