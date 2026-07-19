import { orchestrationCommands } from '../src/commands/orchestrationCommands';
import { useOrchestrationStore } from '../src/stores/orchestrationStore';

// Need to ensure the registry is initialized by importing orchestrator index
import '../src/orchestrator/index';

async function testWebsiteGeneration() {
  console.log('\n=== Testing Website Generation Orchestrator ===');
  
  console.log('\n1. Test Full Generation Pipeline');
  let result = await orchestrationCommands.startGeneration();
  
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Duration: ${result.durationMs}ms`);
    console.log(`Execution Log:`);
    result.response.executionLog.forEach(log => {
      console.log(`  - ${log.phase}: ${log.status}`);
    });
    console.log(`Final Package ID: ${result.response.finalResult?.phase_infrastructure?.id || 'N/A'}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n2. Test Partial Generation Pipeline (Skip Composition and Infrastructure)');
  result = await orchestrationCommands.startGeneration(undefined, ['phase_composition', 'phase_infrastructure']);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Phases Executed: ${result.response.executionLog.length}`);
  }

  console.log('\n3. Test Store Integration');
  const store = useOrchestrationStore.getState();
  console.log(`Orchestration History Entries: ${store.history.size}`);
}

testWebsiteGeneration();
