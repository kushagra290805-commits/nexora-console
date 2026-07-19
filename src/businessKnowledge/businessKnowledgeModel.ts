export interface ContactDetails {
  phone?: string;
  email?: string;
  whatsapp?: string;
}

export interface LocationDetails {
  address?: string;
  coordinates?: { lat: number; lng: number };
}

export interface DiscoveredAsset {
  id: string;
  url: string;
  type: 'logo' | 'cover' | 'interior' | 'exterior' | 'team' | 'product' | 'service' | 'gallery';
  source: string;
  recommendation?: 'KEEP' | 'ENHANCE' | 'UPSCALE' | 'REMOVE_BACKGROUND' | 'REGENERATE' | 'REJECT';
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
}

export interface VerificationField {
  value: any;
  status: 'VERIFIED' | 'NEEDS_REVIEW' | 'MISSING' | 'CONFLICTING';
  confidenceScore: number;
}

export interface BusinessKnowledgeModel {
  id: string;
  name: VerificationField;
  description: VerificationField;
  categories: VerificationField;
  website: VerificationField;
  contacts: {
    phone: VerificationField;
    email: VerificationField;
    whatsapp: VerificationField;
  };
  location: {
    address: VerificationField;
    coordinates: VerificationField;
  };
  openingHours: VerificationField;
  services: VerificationField;
  products: VerificationField;
  reviewsSummary: VerificationField;
  socialLinks: {
    facebook: VerificationField;
    instagram: VerificationField;
    linkedin: VerificationField;
  };
  assets: DiscoveredAsset[];
  enrichedContent?: {
    overview: string;
    servicesOverview: string;
    uniqueSellingPoints: string[];
    industryClassification: string;
  };
  sourceMetadata: {
    discoveredAt: string;
    providersUsed: string[];
  };
}
