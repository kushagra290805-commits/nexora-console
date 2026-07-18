import { VC_REGISTRY } from './registry/versionControlRegistry';
import { GitProvider } from './providers/gitProvider';

// Register built-in providers
VC_REGISTRY.register('git', new GitProvider());

export * from './versionControlContext';
export * from './versionControlResult';
export * from './versionControlSession';
export * from './versionControlProvider';
