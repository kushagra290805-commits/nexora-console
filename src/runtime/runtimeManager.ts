import { RUNTIME_REGISTRY } from './registry/runtimeRegistry';
import { RuntimeSession } from './runtimeSession';
import type { RuntimeContext } from './runtimeContext';
import type { RuntimeResult, HealthStatus } from './runtimeResult';
import { useRuntimeStore } from '../stores/runtimeStore';
import {
  emitRuntimeStarted,
  emitRuntimeStopped,
  emitRuntimeRestarted,
  emitRuntimeFailed,
  emitRuntimeHealthy,
  emitRuntimeUnhealthy
} from '../events/workspaceEvents';

export class RuntimeManager {
  private activeSessions: Map<string, RuntimeSession> = new Map();
  private allocatedPorts: Set<number> = new Set();
  
  // Port allocation logic
  private async allocatePort(): Promise<number> {
    for (let port = 3000; port < 4000; port++) {
      if (!this.allocatedPorts.has(port)) {
        this.allocatedPorts.add(port);
        return port;
      }
    }
    throw new Error('No available ports');
  }

  private releasePort(port: number) {
    this.allocatedPorts.delete(port);
  }

  public async start(context: RuntimeContext): Promise<RuntimeResult> {
    const existing = this.activeSessions.get(context.workspaceId);
    if (existing && existing.state === 'Running') {
      return { success: true, port: existing.port!, url: `http://localhost:${existing.port}`, processId: existing.processId! };
    }

    const session = new RuntimeSession(context);
    this.activeSessions.set(context.workspaceId, session);
    useRuntimeStore.getState().addSession(session);
    
    session.state = 'Starting';
    useRuntimeStore.getState().updateSessionState(session.id, 'Starting');
    session.log('info', 'Allocating port...');

    try {
      const port = await this.allocatePort();
      session.port = port;

      const adapter = RUNTIME_REGISTRY.get(context.framework);
      if (!adapter) {
        throw new Error(`No runtime adapter for framework: ${context.framework}`);
      }

      session.log('info', 'Invoking framework adapter startup...');
      const result = await adapter.start(session);

      if (result.success) {
        session.state = 'Running';
        session.startTime = Date.now();
        session.processId = result.processId || `mock-pid-${Math.random()}`;
        
        useRuntimeStore.getState().updateSessionState(session.id, 'Running');
        emitRuntimeStarted({ workspaceId: context.workspaceId, port: session.port });
        return { success: true, port: session.port, url: result.url, processId: session.processId };
      } else {
        session.state = 'Failed';
        useRuntimeStore.getState().updateSessionState(session.id, 'Failed');
        emitRuntimeFailed({ workspaceId: context.workspaceId, errors: result.errors });
        this.releasePort(port);
        return result;
      }
    } catch (e: any) {
      session.log('error', e.message);
      session.state = 'Failed';
      useRuntimeStore.getState().updateSessionState(session.id, 'Failed');
      emitRuntimeFailed({ workspaceId: context.workspaceId, errors: [e.message] });
      if (session.port) this.releasePort(session.port);
      return { success: false, errors: [e.message] };
    }
  }

  public async stop(workspaceId: string): Promise<RuntimeResult> {
    const session = this.activeSessions.get(workspaceId);
    if (!session) return { success: false, errors: ['No active session found'] };

    session.state = 'Stopping';
    useRuntimeStore.getState().updateSessionState(session.id, 'Stopping');

    const adapter = RUNTIME_REGISTRY.get(session.context.framework);
    if (adapter) {
      await adapter.stop(session);
    }

    session.state = 'Stopped';
    useRuntimeStore.getState().updateSessionState(session.id, 'Stopped');
    if (session.port) {
      this.releasePort(session.port);
    }
    
    this.activeSessions.delete(workspaceId);
    emitRuntimeStopped({ workspaceId });
    return { success: true };
  }

  public async restart(workspaceId: string): Promise<RuntimeResult> {
    const session = this.activeSessions.get(workspaceId);
    if (!session) return { success: false, errors: ['No active session found'] };

    session.state = 'Restarting';
    useRuntimeStore.getState().updateSessionState(session.id, 'Restarting');
    emitRuntimeRestarted({ workspaceId });

    const adapter = RUNTIME_REGISTRY.get(session.context.framework);
    if (adapter) {
      const result = await adapter.restart(session);
      if (result.success) {
        session.state = 'Running';
        session.startTime = Date.now();
        useRuntimeStore.getState().updateSessionState(session.id, 'Running');
        return result;
      } else {
        session.state = 'Failed';
        useRuntimeStore.getState().updateSessionState(session.id, 'Failed');
        emitRuntimeFailed({ workspaceId, errors: result.errors });
        return result;
      }
    }
    return { success: false, errors: ['Adapter not found'] };
  }

  public async checkHealth(workspaceId: string): Promise<HealthStatus | null> {
    const session = this.activeSessions.get(workspaceId);
    if (!session) return null;

    const adapter = RUNTIME_REGISTRY.get(session.context.framework);
    if (adapter) {
      const status = await adapter.healthCheck(session);
      session.healthStatus = status;
      useRuntimeStore.getState().updateHealth(session.id, status);
      
      if (status.isAlive && status.isFrameworkReady) {
        emitRuntimeHealthy({ workspaceId });
      } else {
        emitRuntimeUnhealthy({ workspaceId, status });
      }
      return status;
    }
    return null;
  }
}

export const runtimeManager = new RuntimeManager();
