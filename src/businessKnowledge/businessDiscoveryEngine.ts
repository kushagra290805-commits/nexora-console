import type { BusinessKnowledgeContext } from './businessKnowledgeContext';
import { PROVIDER_REGISTRY } from './registry/providerRegistry';

export class BusinessDiscoveryEngine {
  public async discover(context: BusinessKnowledgeContext, providerIds?: string[]) {
    const rawData: Record<string, any> = {};
    const providers = providerIds 
      ? providerIds.map(id => PROVIDER_REGISTRY.get(id)).filter(Boolean)
      : PROVIDER_REGISTRY.list();

    for (const provider of providers) {
      if (provider) {
        const data = await provider.discoverBusiness(context);
        const contacts = await provider.discoverContacts(context);
        const location = await provider.discoverLocation(context);
        const social = await provider.discoverSocialLinks(context);
        
        // Very simplistic merge for Phase 10T mock
        Object.assign(rawData, data, { contacts: { ...rawData.contacts, ...contacts } }, { location: { ...rawData.location, ...location } }, { socialLinks: { ...rawData.socialLinks, ...social } });
      }
    }

    return rawData;
  }
}

export const businessDiscoveryEngine = new BusinessDiscoveryEngine();
