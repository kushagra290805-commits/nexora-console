export interface IndustryProfile {
  id: string;
  name: string;
  commonFeatures: string[];
  typicalAudience: string[];
  defaultTone: string;
}

class IndustryRegistry {
  private industries = new Map<string, IndustryProfile>();

  constructor() {
    // Seed foundational industry knowledge
    this.register({
      id: 'restaurant',
      name: 'Restaurant',
      commonFeatures: ['Online Ordering', 'Menu', 'Reservation System', 'Gallery'],
      typicalAudience: ['Local Diners', 'Tourists', 'Foodies'],
      defaultTone: 'Inviting and Appetizing'
    });
    this.register({
      id: 'clinic',
      name: 'Clinic',
      commonFeatures: ['Appointment Booking', 'Patient Portal', 'Services List', 'Testimonials'],
      typicalAudience: ['Patients', 'Healthcare Seekers'],
      defaultTone: 'Professional and Caring'
    });
    this.register({
      id: 'ecommerce',
      name: 'E-commerce',
      commonFeatures: ['Product Catalog', 'Shopping Cart', 'Payment Gateway', 'Customer Reviews'],
      typicalAudience: ['Online Shoppers', 'Consumers'],
      defaultTone: 'Persuasive and Trustworthy'
    });
  }

  register(profile: IndustryProfile) {
    this.industries.set(profile.id, profile);
  }

  get(id: string): IndustryProfile | undefined {
    return this.industries.get(id);
  }

  findBestMatch(rawText: string): IndustryProfile | undefined {
    const text = rawText.toLowerCase();
    for (const [id, profile] of this.industries.entries()) {
      if (text.includes(id) || text.includes(profile.name.toLowerCase())) {
        return profile;
      }
    }
    return undefined;
  }
}

export const INDUSTRY_REGISTRY = new IndustryRegistry();
