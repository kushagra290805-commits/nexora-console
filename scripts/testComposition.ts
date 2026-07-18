import { compositionCommands } from '../src/commands/compositionCommands';
import type { ProjectIntelligenceModel } from '../src/intelligence/projectIntelligence';
import type { BrandResponse } from '../src/brand/brandResponse';
import type { PlannedAsset } from '../src/asset/assetPlanner';
import type { MediaResponse } from '../src/media/mediaResponse';
import { useCompositionStore } from '../src/stores/compositionStore';

async function testComposition() {
  console.log('\n=== Testing Composition & Assembly Engine ===');
  
  const mockIntel = { businessProfile: { industry: 'ecommerce' } } as ProjectIntelligenceModel;
  const mockBrand = { identity: { visualStyle: 'Modern' } } as BrandResponse;
  
  const mockAssets: PlannedAsset[] = [
    { id: 'a1', typeId: 'hero', sectionPurpose: 'Main Hero', plannedPrompt: '', specifications: {} as any, status: 'Generated' }
  ];
  const mockMedia: MediaResponse[] = [
    { assetId: 'a1', mediaUrl: 'vfs://assets/1.webp', metadata: {} as any, diagnostics: { warnings: [], errors: [] } }
  ];

  console.log('\n1. Test Composition (React Profile)');
  let result = await compositionCommands.composeProject('react', mockIntel, mockBrand, mockAssets, mockMedia);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Nodes in Graph: ${result.response.graph.nodes.size}`);
    console.log(`Manifest Path: ${result.response.manifestPath}`);
    console.log(`Files Generated: ${result.response.metadata.filesGenerated}`);
    console.log(`Dependencies: ${Object.keys(result.response.metadata.dependencies).join(', ')}`);
  }

  console.log('\n2. Test Composition (Next.js Profile)');
  result = await compositionCommands.composeProject('nextjs', mockIntel, mockBrand, mockAssets, mockMedia);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Framework: ${result.response.metadata.framework}`);
    console.log(`Has Next.js Dependency: ${!!result.response.metadata.dependencies['next']}`);
  }

  console.log('\n3. Test Store Integration');
  const store = useCompositionStore.getState();
  console.log(`Composition History Entries: ${store.history.size}`);
}

testComposition();
