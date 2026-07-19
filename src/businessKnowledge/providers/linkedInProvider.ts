import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';

export class LinkedInProvider implements IBusinessKnowledgeProvider {
  id = 'linkedin';
  name = 'LinkedIn';

  async discoverBusiness() { return {}; }
  async discoverAssets() { return []; }
  async discoverContacts() { return {}; }
  async discoverLocation() { return {}; }
  async discoverSocialLinks() { return {}; }
}
