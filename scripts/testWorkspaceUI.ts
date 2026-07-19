import { eventBus } from '../src/events/eventBus';

async function testWorkspaceUI() {
  console.log('=== Starting Workspace UI Mock Verification ===');
  
  console.log('[1] Mocking Project State Changes...');
  eventBus.emit('PROJECT_STATE_CHANGED', { previousState: 'Lead', newState: 'Discovery' });
  
  console.log('[2] Mocking Generation Events...');
  eventBus.emit('GENERATION_STARTED', { projectId: 'mock-123' });
  
  setTimeout(() => {
    eventBus.emit('GENERATION_FAILED', { errors: ['Mock Timeout from Test Script'] });
  }, 100);

  setTimeout(() => {
    console.log('[3] Mocking Collaboration Approval...');
    eventBus.emit('ITEM_APPROVED', { approvalId: 'test' });
  }, 200);

  setTimeout(() => {
    console.log('All mock events fired. UI should update automatically via eventBus subscriptions.');
    console.log('Verification Complete.');
  }, 300);
}

testWorkspaceUI();
