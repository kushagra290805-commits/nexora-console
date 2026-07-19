export * from './orchestrationContext';
export * from './orchestrationRequest';
export * from './orchestrationResponse';
export * from './orchestrationResult';
export * from './orchestrationSession';
export * from './pipelineRegistry';
export * from './executionPlanner';
export * from './executionEngine';
export * from './recoveryEngine';
export * from './resultAggregator';
export * from './workflowEngine';
export * from './websiteGenerationOrchestrator';

// Initialize and Register pipeline phases
import { PIPELINE_REGISTRY } from './pipelineRegistry';

PIPELINE_REGISTRY.register({
  id: 'phase_business_knowledge',
  name: 'Business Knowledge Acquisition',
  dependencies: [],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_project_intelligence',
  name: 'Project Intelligence',
  dependencies: ['phase_business_knowledge'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_brand',
  name: 'Brand Identity & Design System',
  dependencies: ['phase_project_intelligence'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_asset_planning',
  name: 'Asset Intelligence & Planning',
  dependencies: ['phase_brand'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_media_generation',
  name: 'Media Generation',
  dependencies: ['phase_asset_planning'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_builder',
  name: 'Builder',
  dependencies: ['phase_project_intelligence'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_composition',
  name: 'Project Composition',
  dependencies: ['phase_builder', 'phase_media_generation'],
  execute: async () => ({ status: 'success' })
});

PIPELINE_REGISTRY.register({
  id: 'phase_infrastructure',
  name: 'Infrastructure & Deployment',
  dependencies: ['phase_composition'],
  execute: async () => ({ status: 'success', id: 'final-deployment-package' })
});
