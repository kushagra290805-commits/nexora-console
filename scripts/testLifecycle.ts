import { lifecycleCommands } from '../src/commands/lifecycleCommands';
import { useLifecycleStore } from '../src/stores/lifecycleStore';
import { lifecycleManager } from '../src/lifecycle/lifecycleManager';

async function testLifecycle() {
  console.log('\n=== Testing Lifecycle & Workflow Engine ===');
  
  const store = useLifecycleStore.getState();

  console.log('\n1. Test Start Project');
  let result = await lifecycleCommands.dispatchAction('StartProject', {});
  console.log(`Start Project Success: ${result.success}`);
  const projectId = result.response?.data?.projectId;
  console.log(`Current State: ${store.getProjectState(projectId)}`);

  console.log('\n2. Test Valid Transitions');
  result = await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Discovery' });
  console.log(`Transition to Discovery Success: ${result.success}`);
  result = await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Planning' });
  console.log(`Transition to Planning Success: ${result.success}`);
  console.log(`Current State: ${store.getProjectState(projectId)}`);

  console.log('\n3. Test Invalid Transition (Planning -> Approval)');
  result = await lifecycleCommands.dispatchAction('TransitionState', { nextState: 'Approval' });
  console.log(`Invalid Transition Blocked: ${!result.success} (Error: ${result.errors?.[0]})`);

  console.log('\n4. Test Milestones');
  store.updateMilestones(projectId, [
    { id: 'm-1', projectId, name: 'Initial Design', status: 'Pending', dependencies: [] },
    { id: 'm-2', projectId, name: 'Client Approval', status: 'Blocked', dependencies: ['m-1'] }
  ]);
  
  // Try complete m-2 directly -> Should fail
  result = await lifecycleCommands.dispatchAction('CompleteMilestone', { milestoneId: 'm-2' });
  console.log(`Complete Blocked Milestone Failed: ${!result.success} (Error: ${result.errors?.[0]})`);
  
  // Complete m-1
  result = await lifecycleCommands.dispatchAction('CompleteMilestone', { milestoneId: 'm-1' });
  console.log(`Complete m-1 Success: ${result.success} (Completion: ${result.response?.data?.percentage}%)`);

  console.log('\n5. Test Diagnostics / Risks');
  // Seed an overdue deadline
  store.updateDeadlines(projectId, [
    { id: 'd-1', projectId, name: 'Design Due', dueDate: new Date(Date.now() - 1000000).toISOString() }
  ]);
  const risks = lifecycleManager.runDiagnostics(projectId);
  console.log('Detected Risks:');
  risks.forEach(r => console.log(`  - ${r}`));

  console.log('\n6. Test Cancellation');
  result = await lifecycleCommands.dispatchAction('CancelProject', {});
  console.log(`Cancel Project Success: ${result.success}`);
  console.log(`Current State: ${store.getProjectState(projectId)}`);
  
  console.log('\n7. Test Store Integration');
  console.log(`Lifecycle History Entries: ${store.history.size}`);
}

testLifecycle();
