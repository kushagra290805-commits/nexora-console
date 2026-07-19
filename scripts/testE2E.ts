import { eventBus } from '../src/events/eventBus';
import { lifecycleCommands } from '../src/commands/lifecycleCommands';
import { operationsCommands } from '../src/commands/operationsCommands';
import { useLifecycleStore } from '../src/stores/lifecycleStore';
import { useOperationsStore } from '../src/stores/operationsStore';
import { E2EReporter, E2EReportData, E2EEventLog, E2EStateTransition } from './e2eReporter';

// Ensure registries are loaded
import '../src/operations/index';
import '../src/lifecycle/index';

import { eventSubscriptionEngine } from '../src/operations/eventSubscriptionEngine';

async function runE2E() {
  console.log('\n=== Starting Phase 10Y E2E Integration Simulation ===\n');

  const reportData: E2EReportData = {
    startTime: Date.now(),
    endTime: 0,
    events: [],
    transitions: [],
    coverage: {
      'Lifecycle Engine': false,
      'Operations Engine': false,
      'Failure Injection & Recovery': false,
      'State Transitions': false,
    },
    failures: [],
    healthScore: 100
  };

  const logEvent = (engine: string, action: string, details: string) => {
    reportData.events.push({ timestamp: Date.now(), engine, action, details });
    console.log(`[${engine}] ${action}: ${details}`);
  };

  // Wire Event Bus Interceptors
  eventBus.on('PROJECT_STARTED', (payload: any) => {
    logEvent('Lifecycle Engine', 'Start', `Project Started: ${payload.projectId}`);
  });
  
  eventBus.on('PROJECT_STATE_CHANGED', (payload: any) => {
    logEvent('Lifecycle Engine', 'Transition', `State changed: ${payload.previousState} -> ${payload.newState}`);
    reportData.transitions.push({
      timestamp: Date.now(),
      from: payload.previousState,
      to: payload.newState,
      trigger: 'Manual/Automation'
    });
  });

  eventBus.on('AUTOMATION_TRIGGERED', (payload: any) => {
    logEvent('Operations Engine', 'Start', `Triggered Rule: ${payload.ruleId}`);
  });
  
  eventBus.on('ACTION_EXECUTED', (payload: any) => {
    logEvent('Operations Engine', 'Execute', `Executed Action: ${payload.actionType}`);
  });

  // Enable operations engine subscriptions
  eventSubscriptionEngine.subscribeToAll();

  try {
    // 1. Start Project
    logEvent('Test Runner', 'Execute', 'Dispatching StartProject');
    let res = await lifecycleCommands.dispatchAction('StartProject', {});
    if (!res.success) throw new Error('StartProject failed');
    reportData.coverage['Lifecycle Engine'] = true;
    
    const projectId = res.response?.data?.projectId;

    // 2. Move to Generation
    await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Discovery' });
    await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Planning' });
    await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Generation' });

    // 3. Failure Injection (Media Generation Fails)
    logEvent('Test Runner', 'Fail', 'Injecting GENERATION_FAILED Event');
    eventBus.emit('GENERATION_FAILED', { sessionId: 'e2e-session', errors: ['Stable Diffusion Timeout'] });
    
    // Allow async bus to process
    await new Promise(r => setTimeout(r, 100));
    
    const opsHistory = useOperationsStore.getState().history;
    if (opsHistory.size > 0) {
      reportData.coverage['Operations Engine'] = true;
      reportData.coverage['Failure Injection & Recovery'] = true;
      logEvent('Test Runner', 'Recover', 'Risk successfully created by Operations Automation');
    } else {
      throw new Error('Operations Engine did not catch GENERATION_FAILED');
    }

    // 4. Move to Review and Approval
    await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Review' });
    await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Approval' });
    
    // 5. Client Approval -> Automates to Deployment
    logEvent('Test Runner', 'Start', 'Emulating Client Approval via ITEM_APPROVED Event');
    eventBus.emit('ITEM_APPROVED', { sessionId: 'e2e-session', approvalId: 'appr-deploy-e2e' });
    
    // Allow async bus to process
    await new Promise(r => setTimeout(r, 100));

    // Verify State
    const finalState = useLifecycleStore.getState().getProjectState(projectId);
    if (finalState === 'Deployment') {
      logEvent('Lifecycle Engine', 'Validate', 'Project successfully auto-transitioned to Deployment');
      reportData.coverage['State Transitions'] = true;
    } else {
      throw new Error(`Automation failed to transition project to Deployment. Current state: ${finalState}`);
    }

  } catch (error: any) {
    reportData.failures.push(error.message);
    reportData.healthScore -= 50;
    console.error(`\n[!] E2E Failure: ${error.message}`);
  } finally {
    reportData.endTime = Date.now();
    E2EReporter.generateReport(reportData);
  }
}

runE2E();
