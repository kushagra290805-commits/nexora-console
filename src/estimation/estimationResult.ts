import type { EffortEstimate } from './effortEstimate';
import type { PricingEstimate } from './pricingEstimate';
import type { HostingEstimate } from './hostingEstimate';

export interface EstimationResult {
  effort: EffortEstimate;
  pricing: PricingEstimate;
  hosting: HostingEstimate;
}
