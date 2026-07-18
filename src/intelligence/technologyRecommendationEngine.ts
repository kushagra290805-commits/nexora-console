import type { TechnicalProfile } from './projectIntelligence';

export class TechnologyRecommendationEngine {
  public recommend(technicalProfile: TechnicalProfile) {
    const recommendations = [];

    if (technicalProfile.requiredFeatures.includes('Online Ordering') || technicalProfile.requiredFeatures.includes('Payment Gateway')) {
      recommendations.push({ category: 'Backend', selection: 'Node.js + PostgreSQL', confidence: 0.90 });
      recommendations.push({ category: 'ERP', selection: 'Odoo Commerce', confidence: 0.95 });
    } else {
      recommendations.push({ category: 'Frontend', selection: 'Next.js', confidence: 0.85 });
      recommendations.push({ category: 'Hosting', selection: 'Vercel', confidence: 0.90 });
    }

    return recommendations;
  }
}

export const technologyRecommendationEngine = new TechnologyRecommendationEngine();
