import type { InfrastructureRequest } from './infrastructureRequest';
import type { InfrastructureResult } from './infrastructureResult';
import { InfrastructureSession } from './infrastructureSession';
import { infrastructurePlanner } from './infrastructurePlanner';
import { deploymentPlanner } from './deploymentPlanner';
import { environmentDeployment } from './environmentDeployment';
import { costEstimator } from './costEstimator';
import { useDeploymentStore } from '../stores/deploymentStore';
import { 
  emitInfrastructurePlanned, 
  emitDeploymentPreparationStarted,
  emitDeploymentPackageCreated,
  emitDeploymentValidationCompleted,
  emitCostEstimationCompleted,
  emitDeploymentFailed
} from '../events/workspaceEvents';

export class InfrastructureManager {
  public async planInfrastructure(request: InfrastructureRequest): Promise<InfrastructureResult> {
    const session = new InfrastructureSession(request.context.workspaceId);
    session.state = 'Planning';
    
    useDeploymentStore.getState().setActivePlanning(session.id);
    
    const startTime = Date.now();

    try {
      if (!request.context.compositionGraph) {
        throw new Error('Infrastructure planning requires a valid Composition Graph.');
      }

      // 1. Plan Infrastructure
      const profile = infrastructurePlanner.plan(request.context.compositionGraph);
      emitInfrastructurePlanned({ sessionId: session.id, profileId: profile.id });

      // 2. Plan Deployment
      session.state = 'Packaging';
      emitDeploymentPreparationStarted({ sessionId: session.id });
      
      const plan = deploymentPlanner.planDeployment(profile, request.targetProviderOverrides);

      // 3. Generate Environment & Secrets definitions
      const environmentDefinitions = environmentDeployment.generate(profile);

      // 4. Estimate Cost
      const estimatedCost = costEstimator.estimate(profile, plan);
      emitCostEstimationCompleted({ sessionId: session.id, estimatedMonthlyCostUsd: estimatedCost });

      // 5. Create Package
      const deploymentPackage = {
        id: `pkg-${Date.now()}`,
        compositionManifestPath: request.context.manifestPath,
        infrastructureProfile: profile,
        environmentDefinitions,
        deploymentMetadata: plan,
        versionMetadata: {
          timestamp: new Date().toISOString(),
          version: '1.0.0'
        },
        runtimeMetadata: {}
      };

      emitDeploymentPackageCreated({ sessionId: session.id, packageId: deploymentPackage.id });
      emitDeploymentValidationCompleted({ sessionId: session.id, isValid: true });

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        profile,
        deploymentPackage,
        estimatedMonthlyCostUsd: estimatedCost,
        diagnostics: { warnings: [], errors: [] }
      };

      useDeploymentStore.getState().completePlanning(session.id, response);

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useDeploymentStore.getState().failPlanning(session.id, e.message);
      emitDeploymentFailed({ sessionId: session.id, errors: [e.message] });
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const infrastructureManager = new InfrastructureManager();
