import type { BusinessKnowledgeContext } from './businessKnowledgeContext';
import { PROVIDER_REGISTRY } from './registry/providerRegistry';
import type { DiscoveredAsset } from './businessKnowledgeModel';

export class AssetDiscoveryEngine {
  public async discover(context: BusinessKnowledgeContext, providerIds?: string[]): Promise<DiscoveredAsset[]> {
    const assets: DiscoveredAsset[] = [];
    const providers = providerIds 
      ? providerIds.map(id => PROVIDER_REGISTRY.get(id)).filter(Boolean)
      : PROVIDER_REGISTRY.list();

    for (const provider of providers) {
      if (provider) {
        const providerAssets = await provider.discoverAssets(context);
        assets.push(...providerAssets);
      }
    }

    return assets;
  }
}

export const assetDiscoveryEngine = new AssetDiscoveryEngine();
