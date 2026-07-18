import { brandManager } from '../src/brand/brandManager';
import type { BrandRequest } from '../src/brand/brandRequest';
import type { ProjectIntelligenceModel } from '../src/intelligence/projectIntelligence';
import { useBrandStore } from '../src/stores/brandStore';

async function testBrand() {
  console.log('\n=== Testing Brand Identity & Design System Engine ===');
  
  // Mock Intelligence Output
  const mockIntel: ProjectIntelligenceModel = {
    businessProfile: {
      businessType: 'Restaurant',
      industry: 'restaurant',
      services: [], products: [], targetAudience: [], goals: [], geographicMarket: [], languages: [], budgetRange: '', timeline: ''
    },
    technicalProfile: { requiredFeatures: [], preferredTechnologies: [] },
    designProfile: { aesthetic: ['Modern'], colorPreferences: [], typographyPreferences: [] },
    contentProfile: { toneOfVoice: '', keyMessages: [] },
    deploymentProfile: { hostingPreference: '', domainStrategy: '' },
    recommendations: { features: [], technologies: [] }
  };

  const req: BrandRequest = {
    id: 'req-1',
    context: { workspaceId: 'w1', projectId: 'p1', timestamp: Date.now(), projectIntelligence: mockIntel }
  };

  console.log('\n1. Test Brand Generation (Using Restaurant Profile fallback to Luxury)');
  let result = await brandManager.generateBrand(req);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Positioning: ${result.response.identity.positioning}`);
    console.log(`Primary Color: ${result.response.tokens.colors.primary}`);
    console.log(`Button Background: ${result.response.componentStyles.buttons.backgroundColor}`);
    console.log(`Accessibility: ${result.response.accessibility.contrastRatios}`);
  }

  console.log('\n2. Test Brand Generation (Override to Playful Style)');
  req.selectedStyle = 'playful';
  result = await brandManager.generateBrand(req);
  console.log(`Success: ${result.success}`);
  if (result.response) {
    console.log(`Positioning: ${result.response.identity.positioning}`);
    console.log(`Primary Color: ${result.response.tokens.colors.primary}`);
    console.log(`Button Border Radius: ${result.response.componentStyles.buttons.borderRadius}`);
  }

  console.log('\n3. Test Store & History Tracking');
  const history = useBrandStore.getState().history;
  console.log(`History Entries: ${history.length}`);
  console.log(`Last Selected Style override: ${history[0].request.selectedStyle}`);
}

testBrand();
