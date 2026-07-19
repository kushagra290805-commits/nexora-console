export * from './operationsContext';
export * from './operationsRequest';
export * from './operationsResponse';
export * from './operationsResult';
export * from './operationsSession';

export * from './automationRuleEngine';
export * from './eventSubscriptionEngine';
export * from './actionExecutionEngine';
export * from './automationRegistry';
export * from './operationsManager';

// Register built-in rules
import { AUTOMATION_REGISTRY } from './automationRegistry';

AUTOMATION_REGISTRY.register({
  id: 'rule_client_approval_to_deploy',
  name: 'Client Approval → Prepare Deployment',
  triggerEvent: 'ItemApproved',
  priority: 100,
  enabled: true,
  retryPolicy: { maxRetries: 3, delayMs: 1000 },
  condition: (event: any) => event.type === 'ItemApproved' && event.payload.approvalId.startsWith('appr-deploy'), // Mock check
  actions: [
    { type: 'TransitionLifecycle', payloadBuilder: () => ({ nextState: 'Deployment' }) },
    { type: 'NotifyUser', payloadBuilder: () => ({ message: 'Deployment phase started.' }) }
  ]
});

AUTOMATION_REGISTRY.register({
  id: 'rule_generation_failed',
  name: 'Generation Failure → Risk + Notification',
  triggerEvent: 'GenerationFailed',
  priority: 200, // higher priority to catch failures immediately
  enabled: true,
  retryPolicy: { maxRetries: 1, delayMs: 0 },
  condition: (event: any) => event.type === 'GenerationFailed',
  actions: [
    { type: 'CreateRisk', payloadBuilder: (event: any) => ({ riskDescription: `Generation Failed: ${event.payload.errors.join(', ')}` }) }
  ]
});

AUTOMATION_REGISTRY.register({
  id: 'rule_milestone_advance',
  name: 'Milestone Complete → Advance Workflow',
  triggerEvent: 'MilestoneCompleted',
  priority: 50,
  enabled: true,
  retryPolicy: { maxRetries: 3, delayMs: 1000 },
  condition: (event: any) => event.type === 'MilestoneCompleted',
  actions: [
    { type: 'AdvanceWorkflow', payloadBuilder: () => ({}) }
  ]
});
