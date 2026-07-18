import { RUNTIME_REGISTRY } from './registry/runtimeRegistry';
import { ReactRuntimeAdapter } from './frameworks/reactRuntime';
import { NextRuntimeAdapter } from './frameworks/nextRuntime';
import { OdooRuntimeAdapter } from './frameworks/odooRuntime';

RUNTIME_REGISTRY.register('react', new ReactRuntimeAdapter());
RUNTIME_REGISTRY.register('nextjs', new NextRuntimeAdapter());
RUNTIME_REGISTRY.register('odoo', new OdooRuntimeAdapter());

export * from './runtimeContext';
export * from './runtimeResult';
export * from './runtimeSession';
export * from './runtimeManager';
