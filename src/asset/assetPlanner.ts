import type { AssetContext } from './assetContext';
import { ASSET_REGISTRY } from './assetRegistry';
import { promptPlanningEngine } from './promptPlanningEngine';
import type { AssetSpecification } from './assetSpecifications';

export interface PlannedAsset {
  id: string;
  typeId: string;
  sectionPurpose: string;
  plannedPrompt: string;
  specifications: AssetSpecification;
  status: 'Planned' | 'Generated' | 'Approved';
}

export class AssetPlanner {
  public plan(context: AssetContext, requestedSections?: string[]): PlannedAsset[] {
    const planned: PlannedAsset[] = [];
    const industry = context.projectIntelligence?.businessProfile.industry;
    
    const sections = requestedSections || ['hero', 'gallery', 'logo'];

    for (const section of sections) {
      const typeDef = ASSET_REGISTRY.get(section);
      if (!typeDef) continue;

      const prompt = promptPlanningEngine.generatePrompt(section, context.projectIntelligence, context.brandIdentity);
      
      planned.push({
        id: `asset-${section}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        typeId: section,
        sectionPurpose: `${typeDef.name} for ${industry || 'general'}`,
        plannedPrompt: prompt,
        specifications: typeDef.defaultSpec,
        status: 'Planned'
      });
    }

    return planned;
  }
}

export const assetPlanner = new AssetPlanner();
