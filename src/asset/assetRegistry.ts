import type { AssetSpecification } from './assetSpecifications';
import { ASSET_SPECS } from './assetSpecifications';

export interface AssetTypeDefinition {
  typeId: string;
  name: string;
  defaultSpec: AssetSpecification;
}

class AssetRegistry {
  private types = new Map<string, AssetTypeDefinition>();

  constructor() {
    this.register({ typeId: 'hero', name: 'Hero Image', defaultSpec: ASSET_SPECS.hero });
    this.register({ typeId: 'gallery', name: 'Gallery Image', defaultSpec: ASSET_SPECS.gallery });
    this.register({ typeId: 'logo', name: 'Logo', defaultSpec: ASSET_SPECS.logo });
    this.register({ typeId: 'icon', name: 'Icon', defaultSpec: ASSET_SPECS.icon });
    this.register({ typeId: 'team', name: 'Team Photo', defaultSpec: ASSET_SPECS.team });
    this.register({ typeId: 'product', name: 'Product Image', defaultSpec: ASSET_SPECS.product });
    this.register({ typeId: 'favicon', name: 'Favicon', defaultSpec: ASSET_SPECS.favicon });
  }

  register(def: AssetTypeDefinition) {
    this.types.set(def.typeId, def);
  }

  get(typeId: string): AssetTypeDefinition | undefined {
    return this.types.get(typeId);
  }
}

export const ASSET_REGISTRY = new AssetRegistry();
