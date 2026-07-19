import { businessKnowledgeCommands } from '../src/commands/businessKnowledgeCommands';
import { useBusinessKnowledgeStore } from '../src/stores/businessKnowledgeStore';

async function testBusinessKnowledge() {
  console.log('\n=== Testing Business Knowledge Acquisition Engine ===');
  
  const seedData = {
    businessName: 'Nexora Innovations',
    websiteUrl: 'https://nexora.com',
    manualInputs: {
      contacts: { phone: '(555) 123-4567' }
    }
  };

  console.log('\n1. Test Full Discovery (All Providers)');
  let result = await businessKnowledgeCommands.discoverBusiness(seedData);
  
  console.log(`Success: ${result.success}`);
  if (result.response) {
    const { model } = result.response;
    console.log(`Business Name: ${model.name.value} [${model.name.status}]`);
    console.log(`Categories: ${model.categories.value?.join(', ')}`);
    console.log(`Website: ${model.website.value} [${model.website.status}]`);
    console.log(`Phone: ${model.contacts.phone.value} [${model.contacts.phone.status}]`);
    console.log(`Assets Discovered: ${model.assets.length}`);
    if (model.assets.length > 0) {
      console.log(`Asset 1: ${model.assets[0].type} from ${model.assets[0].source} (Recommendation: ${model.assets[0].recommendation})`);
    }
    console.log(`\nEnriched Overview: ${model.enrichedContent?.overview}`);
  } else {
    console.log(`Errors: ${result.errors?.join(', ')}`);
  }

  console.log('\n2. Test Store Integration');
  const store = useBusinessKnowledgeStore.getState();
  console.log(`Business Knowledge History Entries: ${store.history.size}`);
}

testBusinessKnowledge();
