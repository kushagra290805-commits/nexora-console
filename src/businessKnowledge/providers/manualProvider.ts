import type { IBusinessKnowledgeProvider } from './businessKnowledgeProvider';
import type { BusinessKnowledgeContext } from '../businessKnowledgeContext';

export class ManualProvider implements IBusinessKnowledgeProvider {
  id = 'manual';
  name = 'Manual Input';

  async discoverBusiness(context: BusinessKnowledgeContext) {
    return context.seedData?.manualInputs?.business || {};
  }
  async discoverAssets() { return []; }
  async discoverContacts(context: BusinessKnowledgeContext) { return context.seedData?.manualInputs?.contacts || {}; }
  async discoverLocation(context: BusinessKnowledgeContext) { return context.seedData?.manualInputs?.location || {}; }
  async discoverSocialLinks(context: BusinessKnowledgeContext) { return context.seedData?.manualInputs?.socialLinks || {}; }
}
