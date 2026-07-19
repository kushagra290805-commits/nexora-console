import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';
import type { BusinessKnowledgeContext } from '../businessKnowledgeContext';

export class GoogleBusinessProvider implements IBusinessKnowledgeProvider {
  id = 'google-business';
  name = 'Google Business Profile';

  async discoverBusiness(context: BusinessKnowledgeContext) {
    return { name: context.seedData?.businessName || 'Mock Business', categories: ['Tech', 'Software'] };
  }
  async discoverAssets() { return []; }
  async discoverContacts() { return { phone: '+1234567890' }; }
  async discoverLocation() { return { address: '123 Tech Lane', coordinates: { lat: 37.7749, lng: -122.4194 } }; }
  async discoverSocialLinks() { return {}; }
}
