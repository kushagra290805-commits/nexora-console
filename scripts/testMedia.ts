import { mediaCommands } from '../src/commands/mediaCommands';
import type { PlannedAsset } from '../src/asset/assetPlanner';
import { useMediaStore } from '../src/stores/mediaStore';
import '../src/media';

async function testMedia() {
  console.log('\n=== Testing Media Generation Engine ===');
  
  const mockAsset: PlannedAsset = {
    id: 'asset-hero-1234',
    typeId: 'hero',
    sectionPurpose: 'Hero section for modern tech',
    plannedPrompt: 'A highly detailed hero banner...',
    status: 'Planned',
    specifications: {
      width: 1920, height: 1080, aspectRatio: '16:9', format: 'webp', transparency: false, quality: 85, usage: 'Hero'
    }
  };

  console.log('\n1. Test Media Generation (Default Provider - OpenAI)');
  let result = await mediaCommands.generateMedia(mockAsset);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Media URL: ${result.response.mediaUrl}`);
    console.log(`Provider: ${result.response.metadata.providerId}`);
    console.log(`Cost Estimate: $${result.response.metadata.costEstimateUsd}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n2. Test Media Generation (Override Provider - Flux)');
  result = await mediaCommands.generateMedia(mockAsset, 'flux');
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Media URL: ${result.response.mediaUrl}`);
    console.log(`Provider: ${result.response.metadata.providerId}`);
    console.log(`Model: ${result.response.metadata.model}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n3. Test Media Generation (Override Provider - Leonardo)');
  result = await mediaCommands.generateMedia(mockAsset, 'leonardo');
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Media URL: ${result.response.mediaUrl}`);
    console.log(`Provider: ${result.response.metadata.providerId}`);
    console.log(`Model: ${result.response.metadata.model}`);
  }

  console.log('\n4. Test Media Store Integration');
  const store = useMediaStore.getState();
  console.log(`Active Jobs: ${store.activeJobs.size}`);
  console.log(`Completed Jobs: ${store.completedJobs.size}`);
  console.log(`Total Estimated Cost: $${store.totalEstimatedCostUsd.toFixed(3)}`);
}

testMedia();
