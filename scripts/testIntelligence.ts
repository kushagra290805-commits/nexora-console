import { intelligenceCommands } from '../src/commands/intelligenceCommands';
import { INDUSTRY_REGISTRY } from '../src/intelligence/industryRegistry';
import { useIntelligenceStore } from '../src/stores/intelligenceStore';

async function testIntelligence() {
  console.log('\n=== Testing Project Intelligence Engine ===');
  
  console.log(`Registered Industries: ${INDUSTRY_REGISTRY.findBestMatch('restaurant')?.name}, ${INDUSTRY_REGISTRY.findBestMatch('clinic')?.name}, ${INDUSTRY_REGISTRY.findBestMatch('ecommerce')?.name}`);

  console.log('\n1. Test Requirement Analysis (Restaurant)');
  let result = await intelligenceCommands.analyzeRequirements('I need a new website for my Italian restaurant in New York. We need to take orders online.');
  console.log(`Success: ${result.success}`);
  if (result.response) {
    const i = result.response.intelligence;
    console.log(`Detected Industry: ${i.businessProfile.businessType}`);
    console.log(`Target Audience: ${i.businessProfile.targetAudience.join(', ')}`);
    console.log(`Tone: ${i.contentProfile.toneOfVoice}`);
    
    console.log(`\nFeature Recommendations:`);
    i.recommendations.features.forEach(f => console.log(`- ${f.feature} (${f.confidence})`));
    
    console.log(`\nTechnology Recommendations:`);
    i.recommendations.technologies.forEach(t => console.log(`- ${t.category}: ${t.selection} (${t.confidence})`));
  }

  console.log('\n2. Test Requirement Analysis (Ambiguous/Unknown)');
  result = await intelligenceCommands.analyzeRequirements('I need a website but I am not sure what I am doing yet.');
  console.log(`Success: ${result.success}`);
  if (result.response) {
    const i = result.response.intelligence;
    console.log(`Detected Industry: ${i.businessProfile.businessType}`);
    console.log(`Diagnostics Warnings: ${result.response.diagnostics.warnings.join(', ')}`);
  }

  console.log('\n3. Test Store & History Tracking');
  const history = useIntelligenceStore.getState().history;
  console.log(`History Entries: ${history.length}`);
  console.log(`Last Assessed Industry: ${history[0].response.intelligence.businessProfile.businessType}`);

  console.log('\n4. Test Accept Recommendation');
  intelligenceCommands.acceptRecommendation('Frontend', 'Next.js');
}

testIntelligence();
