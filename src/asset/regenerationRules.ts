import type { PlannedAsset } from './assetPlanner';

export class RegenerationRules {
  public canRegenerate(asset: PlannedAsset): boolean {
    if (asset.status === 'Approved') {
      return false; // Preserve approved assets
    }
    return true;
  }

  public markForRegeneration(assets: PlannedAsset[], filterType?: string): PlannedAsset[] {
    return assets.map(a => {
      if (this.canRegenerate(a) && (!filterType || a.typeId === filterType)) {
        return { ...a, status: 'Planned' };
      }
      return a;
    });
  }
}

export const regenerationRules = new RegenerationRules();
