import { assetCommands } from '../src/commands/assetCommands';
import type { ProjectIntelligenceModel } from '../src/intelligence/projectIntelligence';
import type { BrandResponse } from '../src/brand/brandResponse';
import { useAssetLibraryStore } from '../src/stores/assetLibraryStore';

async function testAsset() {
  console.log('\n=== Testing Asset Intelligence & Planning Engine ===');
  
  const mockIntel = { businessProfile: { industry: 'clinic' } } as ProjectIntelligenceModel;
  const mockBrand = { 
    identity: { visualStyle: 'Professional and Caring', emotionalKeywords: ['Trust'] },
    tokens: { colors: { primary: '#4CAF50' } }
  } as BrandResponse;

  console.log('\n1. Test Asset Planning (Clinic)');
  let result = await assetCommands.planAssets(mockIntel, mockBrand, ['hero', 'logo', 'team']);
  console.log(`Success: ${result.success}`);
  
  if (result.response) {
    const planned = result.response.plannedAssets;
    console.log(`Planned Assets Count: ${planned.length}`);
    planned.forEach(a => {
      console.log(`\n- Type: ${a.typeId}`);
      console.log(`  Spec: ${a.specifications.width}x${a.specifications.height} ${a.specifications.format}`);
      console.log(`  Prompt: ${a.plannedPrompt}`);
    });

    console.log('\n2. Test Asset Approval & Regeneration Rules');
    const firstAssetId = planned[0].id;
    assetCommands.approveAsset(firstAssetId);
    
    console.log(`Approving asset: ${firstAssetId}`);
    let library = useAssetLibraryStore.getState().library;
    console.log(`Approved status: ${library.find(a => a.id === firstAssetId)?.status}`);

    console.log(`Marking 'hero' for regeneration...`);
    assetCommands.regenerateAssets('hero');
    library = useAssetLibraryStore.getState().library;
    console.log(`Post-Regeneration Hero Status (Should remain Approved if it was hero): ${library.find(a => a.id === firstAssetId)?.status}`);
  }
}

testAsset();
