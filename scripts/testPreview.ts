import { MOCK_ARCHITECTURES } from '../src/mocks/mockArchitectures';
import { previewCommands } from '../src/commands/previewCommands';
import { useBuilderStore } from '../src/stores/builderStore';
import { usePreviewStore } from '../src/stores/previewStore';
import '../src/preview'; // Initialize registry

const runTest = async (arch: any, title: string) => {
  console.log(`\n=== Testing Preview Runtime for ${title} ===`);

  // Mock the Builder Store state
  useBuilderStore.setState({
    activeArchitecture: arch,
    activeManifest: {
      metadata: { id: `manifest-${title.replace(/\s+/g, '-')}`, name: title, description: '', createdAt: '', updatedAt: '' },
      architecture: arch,
      framework: arch.frontendFramework,
      deploymentProfileId: 'test',
      schemaVersion: '1.0',
      capabilities: [],
      registryVersions: {},
      builderVersion: '1.0'
    },
    activeDocument: {
      id: 'root-doc',
      type: 'document',
      name: title,
      properties: {},
      children: []
    }
  } as any);

  console.log('Starting preview...');
  await previewCommands.startPreview();
  
  const status = usePreviewStore.getState().status;
  const url = usePreviewStore.getState().previewUrl;
  console.log(`Preview Status: ${status}`);
  console.log(`Preview URL: ${url}`);
  
  if (status !== 'Running') {
    console.error('Preview failed to start!');
    console.error(usePreviewStore.getState().logs);
    return;
  }

  console.log('Refreshing preview...');
  await previewCommands.refreshPreview();
  
  const refreshStatus = usePreviewStore.getState().status;
  console.log(`Refresh Status: ${refreshStatus}`);

  console.log('Stopping preview...');
  await previewCommands.stopPreview();
  
  const stopStatus = usePreviewStore.getState().status;
  console.log(`Final Status: ${stopStatus}`);
};

async function runAll() {
  await runTest(MOCK_ARCHITECTURES.staticPortfolio, 'Static Portfolio');
  await runTest(MOCK_ARCHITECTURES.businessWebsite, 'Business Website');
  await runTest({ ...MOCK_ARCHITECTURES.erpWebsite, frontendFramework: 'odoo' }, 'Odoo ERP');
}

runAll();
