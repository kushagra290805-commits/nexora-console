import type { BrandIdentity } from './brandResponse';
import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import { styleProfileEngine } from './styleProfileEngine';

export class BrandIdentityEngine {
  public generate(intelligence?: ProjectIntelligenceModel, overrideStyle?: string): BrandIdentity {
    const industry = intelligence?.businessProfile.industry;
    const aesthetic = intelligence?.designProfile.aesthetic;
    
    const styleProfile = overrideStyle 
      ? styleProfileEngine.get(overrideStyle) 
      : styleProfileEngine.determineStyle(industry, aesthetic);

    return {
      personality: intelligence?.businessProfile.goals || ['Professional'],
      tone: intelligence?.contentProfile.toneOfVoice || 'Neutral',
      targetAudience: intelligence?.businessProfile.targetAudience || ['General Public'],
      positioning: `A ${styleProfile?.name || 'Standard'} approach to ${industry || 'business'}.`,
      visualStyle: styleProfile?.visualStyle || 'Standard',
      emotionalKeywords: ['Trust', 'Quality', 'Innovation']
    };
  }
}

export const brandIdentityEngine = new BrandIdentityEngine();
