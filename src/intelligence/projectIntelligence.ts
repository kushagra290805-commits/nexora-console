export interface BusinessProfile {
  businessType: string;
  industry: string;
  services: string[];
  products: string[];
  targetAudience: string[];
  goals: string[];
  geographicMarket: string[];
  languages: string[];
  budgetRange: string;
  timeline: string;
}

export interface TechnicalProfile {
  requiredFeatures: string[];
  preferredTechnologies: string[];
}

export interface DesignProfile {
  aesthetic: string[];
  colorPreferences: string[];
  typographyPreferences: string[];
}

export interface ContentProfile {
  toneOfVoice: string;
  keyMessages: string[];
}

export interface DeploymentProfile {
  hostingPreference: string;
  domainStrategy: string;
}

export interface AIRecommendations {
  features: Array<{ feature: string; confidence: number; rationale: string }>;
  technologies: Array<{ category: string; selection: string; confidence: number }>;
}

export interface ProjectIntelligenceModel {
  businessProfile: BusinessProfile;
  technicalProfile: TechnicalProfile;
  designProfile: DesignProfile;
  contentProfile: ContentProfile;
  deploymentProfile: DeploymentProfile;
  recommendations: AIRecommendations;
}
