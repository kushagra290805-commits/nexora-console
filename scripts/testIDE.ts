import { ideCommands } from '../src/commands/ideCommands';
import { useIDEStore } from '../src/stores/ideStore';
import { IDE_REGISTRY } from '../src/ide/registry/ideRegistry';
import '../src/ide/index'; // Init registry

async function testIDE() {
  console.log('\n=== Testing IDE Integration Foundation ===');
  
  console.log(`Registered Providers: ${IDE_REGISTRY.list().map(p => p.id).join(', ')}`);

  console.log('\n1. Test Antigravity IDE Connection');
  let result = await ideCommands.connectIDE('antigravity');
  console.log(`Connection Success: ${result.success}`);
  
  const session = useIDEStore.getState().activeSession;
  console.log(`Active IDE Session: ${session?.id} (${session?.state})`);

  console.log('\n2. Test Open Workspace in IDE');
  result = await ideCommands.openWorkspace();
  console.log(`Open Success: ${result.success}`);
  console.log(`IDE Message: ${result.response?.message}`);

  console.log('\n3. Test Workspace Synchronization');
  result = await ideCommands.synchronizeWorkspace();
  console.log(`Sync Success: ${result.success}`);
  console.log(`Last Sync Timestamp: ${useIDEStore.getState().activeSession?.lastSyncAt}`);

  console.log('\n4. Disconnect IDE');
  result = await ideCommands.disconnectIDE();
  console.log(`Disconnect Success: ${result.success}`);
  console.log(`Active IDE Session exists: ${!!useIDEStore.getState().activeSession}`);
  
  console.log('\n5. Validate Provider Switching (VS Code)');
  result = await ideCommands.connectIDE('vscode');
  console.log(`Connection Success: ${result.success}`);
  console.log(`Active IDE Provider: ${useIDEStore.getState().activeSession?.providerId}`);
  await ideCommands.disconnectIDE();
}

testIDE();
