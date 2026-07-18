import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import type { BrandResponse } from '../brand/brandResponse';

export class PromptPlanningEngine {
  public generatePrompt(
    assetType: string, 
    intel?: ProjectIntelligenceModel, 
    brand?: BrandResponse
  ): string {
    const industry = intel?.businessProfile.industry || 'generic';
    const visualStyle = brand?.identity.visualStyle || 'clean and modern';
    const primaryColor = brand?.tokens.colors.primary || '#000000';
    const emotionalKeywords = brand?.identity.emotionalKeywords.join(', ') || 'professional';

    const baseStyle = `Professional photography, ${visualStyle} aesthetic, conveying ${emotionalKeywords}.`;
    const lighting = `Studio lighting, high quality, 8k resolution.`;
    const colorHint = `Incorporate subtle elements of color ${primaryColor}.`;

    switch (assetType) {
      case 'hero':
        return `A wide hero banner image for a ${industry} business. ${baseStyle} ${lighting} ${colorHint} Wide composition with negative space for text overlays.`;
      case 'gallery':
        return `A focused detail shot for a ${industry} gallery. ${baseStyle} ${lighting}`;
      case 'logo':
        return `A flat, minimalist logo for a ${industry} brand. Clean lines, vector style. ${colorHint}`;
      case 'team':
        return `A professional corporate headshot of a team member for a ${industry} business. ${baseStyle} Friendly, approachable, plain background.`;
      case 'product':
        return `A high-end product photography shot for a ${industry} catalog. ${baseStyle} Perfect studio lighting, isolated focus.`;
      default:
        return `A high quality image for a ${industry} website. ${baseStyle}`;
    }
  }
}

export const promptPlanningEngine = new PromptPlanningEngine();
