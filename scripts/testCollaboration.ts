import { collaborationCommands } from '../src/commands/collaborationCommands';
import { useCollaborationStore } from '../src/stores/collaborationStore';
import { activityTimeline } from '../src/collaboration/activityTimeline';

async function testCollaboration() {
  console.log('\n=== Testing Collaboration Platform ===');
  
  const targetId = 'proj-123';

  console.log('\n1. Test Client Review flow');
  let result = await collaborationCommands.dispatchAction('StartReview', { targetType: 'Project', targetId }, 'client-1', 'Client');
  console.log(`Start Review Success: ${result.success}`);
  
  result = await collaborationCommands.dispatchAction('AddComment', { targetId, content: 'Change the hero image', priority: 'High' }, 'client-1', 'Client');
  console.log(`Add Comment Success: ${result.success}`);

  result = await collaborationCommands.dispatchAction('RequestChanges', { targetId, description: 'Please update the hero section', priority: 'High' }, 'client-1', 'Client');
  console.log(`Request Changes Success: ${result.success}`);

  console.log('\n2. Test Permissions (Developer trying to Approve)');
  result = await collaborationCommands.dispatchAction('Approve', { targetId }, 'dev-1', 'Developer');
  console.log(`Developer Approve Blocked: ${!result.success} (Error: ${result.errors?.[0]})`);

  console.log('\n3. Test File Upload (Designer)');
  result = await collaborationCommands.dispatchAction('UploadAsset', { fileMetadata: { name: 'new-logo.png', type: 'image/png', size: 1024 }, associatedItemId: targetId }, 'design-1', 'Designer');
  console.log(`Designer Upload Success: ${result.success}`);

  console.log('\n4. Test Version Comparison');
  result = await collaborationCommands.dispatchAction('CompareVersions', { targetType: 'Website', baseVersionId: 'v1', targetVersionId: 'v2' }, 'client-1', 'Client');
  console.log(`Compare Versions Success: ${result.success}`);
  if (result.response) {
    console.log(`Found Diffs: ${result.response.data.diff.length}`);
  }

  console.log('\n5. Test Timeline Integration');
  const timeline = activityTimeline.getTimeline('proj-123');
  console.log(`Timeline Events Logged: ${timeline.length}`);
  timeline.forEach(t => console.log(`  - [${t.userId}] ${t.action}`));

  console.log('\n6. Test Store Integration');
  const store = useCollaborationStore.getState();
  console.log(`Collaboration History Entries: ${store.history.size}`);
}

testCollaboration();
