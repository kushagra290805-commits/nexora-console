export * from './infrastructureContext';
export * from './infrastructureRequest';
export * from './infrastructureResponse';
export * from './infrastructureResult';
export * from './infrastructureSession';
export * from './infrastructureProfile';
export * from './deploymentPackage';
export * from './infrastructurePlanner';
export * from './deploymentPlanner';
export * from './environmentDeployment';
export * from './costEstimator';
export * from './infrastructureManager';

export * from './providers/deploymentProvider';
export * from './registry/hostingRegistry';

// Providers
import { HOSTING_REGISTRY } from './registry/hostingRegistry';
import { VercelProvider } from './providers/vercelProvider';
import { RailwayProvider } from './providers/railwayProvider';
import { RenderProvider } from './providers/renderProvider';
import { HostingerProvider } from './providers/hostingerProvider';

HOSTING_REGISTRY.register(new VercelProvider());
HOSTING_REGISTRY.register(new RailwayProvider());
HOSTING_REGISTRY.register(new RenderProvider());
HOSTING_REGISTRY.register(new HostingerProvider());
