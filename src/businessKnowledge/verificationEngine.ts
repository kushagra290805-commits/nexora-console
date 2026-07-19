import type { VerificationField } from './businessKnowledgeModel';

export class VerificationEngine {
  public verify(normalizedData: Record<string, any>): Record<string, VerificationField> {
    const fields: Record<string, VerificationField> = {};

    const wrap = (val: any): VerificationField => {
      if (!val) return { value: null, status: 'MISSING', confidenceScore: 0 };
      // Mock logic: assume valid if exists
      return { value: val, status: 'VERIFIED', confidenceScore: 0.95 };
    };

    fields.name = wrap(normalizedData.name);
    fields.description = wrap(normalizedData.description);
    fields.categories = wrap(normalizedData.categories);
    fields.website = wrap(normalizedData.website);
    
    fields.phone = wrap(normalizedData.contacts?.phone);
    fields.email = wrap(normalizedData.contacts?.email);
    fields.whatsapp = wrap(normalizedData.contacts?.whatsapp);

    fields.address = wrap(normalizedData.location?.address);
    fields.coordinates = wrap(normalizedData.location?.coordinates);

    fields.openingHours = wrap(normalizedData.openingHours);
    fields.services = wrap(normalizedData.services);
    fields.products = wrap(normalizedData.products);
    fields.reviewsSummary = wrap(normalizedData.reviewsSummary);

    fields.facebook = wrap(normalizedData.socialLinks?.facebook);
    fields.instagram = wrap(normalizedData.socialLinks?.instagram);
    fields.linkedin = wrap(normalizedData.socialLinks?.linkedin);

    return fields;
  }
}

export const verificationEngine = new VerificationEngine();
