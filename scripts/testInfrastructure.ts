import { deploymentCommands } from '../src/commands/deploymentCommands';
import { CompositionGraph } from '../src/composition/compositionGraph';
import { useDeploymentStore } from '../src/stores/deploymentStore';

async function testInfrastructure() {
  console.log('\n=== Testing Infrastructure & Deployment Engine ===');
  
  // Mock Graph
  const graph = new CompositionGraph();
  graph.addNode({ id: 'p1', type: 'page', metadata: {}, dependencies: [] });

  console.log('\n1. Test Infrastructure Planning (Default)');
  let result = await deploymentCommands.planInfrastructure(graph, 'vfs://manifest.json');
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Frontend Provider: ${result.response.deploymentPackage.deploymentMetadata.frontendProviderId}`);
    console.log(`Backend Provider: ${result.response.deploymentPackage.deploymentMetadata.backendProviderId}`);
    console.log(`Database Provider: ${result.response.deploymentPackage.deploymentMetadata.databaseProviderId}`);
    console.log(`Estimated Monthly Cost: $${result.response.estimatedMonthlyCostUsd}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n2. Test Infrastructure Planning (With Overrides)');
  result = await deploymentCommands.planInfrastructure(graph, 'vfs://manifest.json', {
    frontend: 'render',
    backend: 'hostinger'
  });
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Frontend Provider: ${result.response.deploymentPackage.deploymentMetadata.frontendProviderId}`);
    console.log(`Backend Provider: ${result.response.deploymentPackage.deploymentMetadata.backendProviderId}`);
    console.log(`Estimated Monthly Cost: $${result.response.estimatedMonthlyCostUsd}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n3. Test Store Integration');
  const store = useDeploymentStore.getState();
  console.log(`Deployment History Entries: ${store.history.size}`);
}

testInfrastructure();
