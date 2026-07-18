import type { CapabilityModel } from '../types/architecture/capabilityModel';
import { ESTIMATION_RULES } from './estimationRules';
import type { EstimationResult } from './estimationResult';
import type { HostingProfile } from '../types/architecture/hostingProfile';

export const estimationEngine = {
  estimate: (
    resolvedCapabilities: CapabilityModel[],
    hostingProfile: HostingProfile | null
  ): EstimationResult => {
    
    const baseHours = resolvedCapabilities.reduce((acc, cap) => acc + cap.estimatedEffortHours, 0);
    const totalHours = Math.ceil(baseHours * ESTIMATION_RULES.riskBuffer);
    
    // Assume 8 hours per day of work
    const deliveryTimeDays = Math.ceil(totalHours / 8);

    const internalProductionCost = totalHours * ESTIMATION_RULES.hourlyRate;
    
    // Selling Price = Internal Cost / (1 - profitMargin)
    const recommendedSellingPrice = internalProductionCost / (1 - ESTIMATION_RULES.profitMargin);

    const rawHostingCost = hostingProfile?.estimatedMonthlyCostUSD || 0;
    const estimatedMonthlyInfrastructureCost = rawHostingCost * ESTIMATION_RULES.hostingMarkup;

    return {
      effort: {
        developmentHours: totalHours,
        deliveryTimeDays
      },
      pricing: {
        internalProductionCost,
        recommendedSellingPrice
      },
      hosting: {
        estimatedMonthlyInfrastructureCost
      }
    };
  }
};
