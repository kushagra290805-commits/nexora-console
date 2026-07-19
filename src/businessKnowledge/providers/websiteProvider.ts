import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';
import type { BusinessKnowledgeContext } from '../businessKnowledgeContext';

export class WebsiteProvider implements IBusinessKnowledgeProvider {
  id = 'website';
  name = 'Existing Website';

  async discoverBusiness(context: BusinessKnowledgeContext) {
    return { website: context.seedData?.websiteUrl || 'https://example.com' };
  }
  async discoverAssets() { return [{ id: 'w1', url: 'https://example.com/logo.png', type: 'logo', source: 'website' }]; }
  async discoverContacts() { return { email: 'info@example.com' }; }
  async discoverLocation() { return {}; }
  async discoverSocialLinks() { return { linkedin: 'https://linkedin.com/company/example' }; }
}
