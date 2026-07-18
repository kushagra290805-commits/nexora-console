import { CAPABILITIES_REGISTRY } from '../registry/capabilities/capabilityRegistry';
import type { CapabilityModel } from '../types/architecture/capabilityModel';

export const capabilityResolver = {
  resolve: (selectedCapabilityIds: string[]): CapabilityModel[] => {
    const resolvedIds = new Set<string>();

    const resolveRecursive = (id: string) => {
      if (resolvedIds.has(id)) return;
      const capability = CAPABILITIES_REGISTRY.find(c => c.id === id);
      if (!capability) return; // Ignore missing for now

      resolvedIds.add(id);

      // Resolve dependencies recursively
      capability.dependencies.forEach(depId => resolveRecursive(depId));
    };

    selectedCapabilityIds.forEach(id => resolveRecursive(id));

    return Array.from(resolvedIds).map(id => CAPABILITIES_REGISTRY.find(c => c.id === id)!);
  }
};
