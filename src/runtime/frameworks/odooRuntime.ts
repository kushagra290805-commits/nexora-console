import type { IRuntimeAdapter } from '../registry/runtimeRegistry';
import type { RuntimeSession } from '../runtimeSession';
import type { RuntimeResult, HealthStatus } from '../runtimeResult';

export class OdooRuntimeAdapter implements IRuntimeAdapter {
  async start(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Initializing Odoo Python Runtime...');
    session.log('info', 'Loading addons and QWeb templates...');
    // Simulate Odoo startup
    await new Promise(resolve => setTimeout(resolve, 800));
    return { success: true, url: `http://localhost:${session.port}/web` };
  }

  async stop(session: RuntimeSession): Promise<RuntimeResult> {
    session.log('info', 'Shutting down Odoo server (SIGINT)...');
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
