import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';

export class FacebookProvider implements IBusinessKnowledgeProvider {
  id = 'facebook';
  name = 'Facebook';

  async discoverBusiness() { return {}; }
  async discoverAssets() { return []; }
  async discoverContacts() { return {}; }
  async discoverLocation() { return {}; }
  async discoverSocialLinks() { return {}; }
}
