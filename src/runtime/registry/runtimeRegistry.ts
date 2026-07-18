import type { RuntimeSession } from '../runtimeSession';
import type { RuntimeResult, HealthStatus } from '../runtimeResult';

export interface IRuntimeAdapter {
  start(session: RuntimeSession): Promise<RuntimeResult>;
  stop(session: RuntimeSession): Promise<RuntimeResult>;
  restart(session: RuntimeSession): Promise<RuntimeResult>;
  healthCheck(session: RuntimeSession): Promise<HealthStatus>;
}

class RuntimeRegistry {
  private adapters: Map<string, IRuntimeAdapter> = new Map();

  register(framework: string, adapter: IRuntimeAdapter) {
    this.adapters.set(framework, adapter);
  }

  get(framework: string): IRuntimeAdapter | undefined {
    return this.adapters.get(framework);
  }
}

export const RUNTIME_REGISTRY = new RuntimeRegistry();
