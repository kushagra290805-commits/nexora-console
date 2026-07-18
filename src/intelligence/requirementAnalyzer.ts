import type { BusinessProfile, TechnicalProfile, DesignProfile, ContentProfile, DeploymentProfile } from './projectIntelligence';
import { INDUSTRY_REGISTRY } from './industryRegistry';

export class RequirementAnalyzer {
  public analyze(rawRequirements: string) {
    const industryMatch = INDUSTRY_REGISTRY.findBestMatch(rawRequirements);
    
    // Mock parsing logic for foundational phase
    // A future implementation would use the AI Orchestrator to parse this deterministically
    const businessProfile: BusinessProfile = {
      businessType: industryMatch ? industryMatch.name : 'Unknown Business',
      industry: industryMatch ? industryMatch.id : 'general',
      services: ['Consulting'],
      products: [],
      targetAudience: industryMatch ? industryMatch.typicalAudience : ['General Audience'],
      goals: ['Increase online presence'],
      geographicMarket: ['Global'],
      languages: ['English'],
      budgetRange: 'Standard',
      timeline: '1 Month'
    };

    const technicalProfile: TechnicalProfile = {
      requiredFeatures: industryMatch ? industryMatch.commonFeatures : ['Contact Form'],
      preferredTechnologies: ['React']
    };

    const designProfile: DesignProfile = {
      aesthetic: ['Modern', 'Clean'],
      colorPreferences: ['Blue', 'White'],
      typographyPreferences: ['Sans-serif']
    };

    const contentProfile: ContentProfile = {
      toneOfVoice: industryMatch ? industryMatch.defaultTone : 'Professional',
      keyMessages: ['Quality service guaranteed']
    };

    const deploymentProfile: DeploymentProfile = {
      hostingPreference: 'Cloud',
      domainStrategy: 'Custom Domain'
    };

    return {
      businessProfile,
      technicalProfile,
      designProfile,
      contentProfile,
      deploymentProfile
    };
  }
}

export const requirementAnalyzer = new RequirementAnalyzer();
