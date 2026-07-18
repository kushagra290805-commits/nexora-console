import type { IRuntimeAdapter } from '../registry/runtimeRegistry';
import type { RuntimeSession } from '../runtimeSession';
import type { RuntimeResult, HealthStatus } from '../runtimeResult';

export class NextRuntimeAdapter implements IRuntimeAdapter {
  async start(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Executing "next dev" (Next.js App Router)...');
    // Simulate Next.js startup
    await new Promise(resolve => setTimeout(resolve, 600));
    return { success: true, url: `http://localhost:${session.port}` };
  }

  async stop(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Terminating Next.js server...');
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
