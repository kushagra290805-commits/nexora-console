import { operationsCommands } from '../src/commands/operationsCommands';
import { useOperationsStore } from '../src/stores/operationsStore';
import { eventSubscriptionEngine } from '../src/operations/eventSubscriptionEngine';
import { eventBus } from '../src/events/eventBus';
import { AUTOMATION_REGISTRY } from '../src/operations/automationRegistry';

// Need to ensure registry is loaded
import '../src/operations/index';

async function testOperations() {
  console.log('\n=== Testing Operations & Automation Engine ===');

  console.log('\n1. Test Event Subscription & Trigger');
  eventSubscriptionEngine.subscribeToAll();

  // Mock firing an event on the bus
  eventBus.emit('ITEM_APPROVED', { sessionId: 'test-session', approvalId: 'appr-deploy-123' });
  eventBus.emit('GENERATION_FAILED', { sessionId: 'test-session', errors: ['API Timeout'] });
  
  // Wait a tick for async bus
  await new Promise(r => setTimeout(r, 100));
  
  const store = useOperationsStore.getState();
  console.log(`Events Caught by Subscription Engine: ${store.caughtEvents.length}`);

  console.log('\n2. Test Execute Automation (Direct via Command)');
  let result = await operationsCommands.dispatchAction('ExecuteAutomation', {
    event: { type: 'ItemApproved', payload: { sessionId: 'test-session', approvalId: 'appr-deploy-123' } }
  });
  console.log(`Execute Automation Success: ${result.success}`);
  if (result.response?.data?.executionResults) {
    result.response.data.executionResults.forEach((res: any) => {
      console.log(`  - Rule ${res.ruleId}: Success=${res.success}`);
    });
  }

  console.log('\n3. Test Disable Rule');
  await operationsCommands.dispatchAction('DisableAutomation', { automationId: 'rule_client_approval_to_deploy' });
  console.log(`Rule Enabled Status: ${AUTOMATION_REGISTRY.getRule('rule_client_approval_to_deploy')?.enabled}`);

  console.log('\n4. Test Store Integration (Retry Queue & History)');
  console.log(`Operations History Entries: ${store.history.size}`);
  
  // Manually queue a retry to test retry
  store.queueRetry({ ruleId: 'rule_mock', action: {} });
  console.log(`Retry Queue Size Before Retry: ${store.retryQueue.length}`);
  
  result = await operationsCommands.dispatchAction('RetryAutomation', {});
  console.log(`Retry Execution Success: ${result.success}`);
  console.log(`Retry Queue Size After Retry: ${useOperationsStore.getState().retryQueue.length}`);
}

testOperations();
