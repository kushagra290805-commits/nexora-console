import type { BrandContext } from './brandContext';

export interface BrandRequest {
  id: string;
  context: BrandContext;
  selectedStyle?: string; // Optional manual override
}
