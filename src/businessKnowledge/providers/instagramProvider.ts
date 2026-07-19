import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';

export class InstagramProvider implements IBusinessKnowledgeProvider {
  id = 'instagram';
  name = 'Instagram';

  async discoverBusiness() { return {}; }
  async discoverAssets() { return []; }
  async discoverContacts() { return {}; }
  async discoverLocation() { return {}; }
  async discoverSocialLinks() { return {}; }
}
