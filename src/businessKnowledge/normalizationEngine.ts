export class NormalizationEngine {
  public normalize(rawData: Record<string, any>): Record<string, any> {
    const normalized = { ...rawData };

    // Phone normalization mock
    if (normalized.contacts?.phone) {
      normalized.contacts.phone = String(normalized.contacts.phone).replace(/[^\d+]/g, '');
    }

    // URL normalization mock
    if (normalized.website && !String(normalized.website).startsWith('http')) {
      normalized.website = `https://${normalized.website}`;
    }

    return normalized;
  }
}

export const normalizationEngine = new NormalizationEngine();
