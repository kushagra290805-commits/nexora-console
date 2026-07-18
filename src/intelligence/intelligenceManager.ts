import type { IntelligenceRequest } from './intelligenceRequest';
import type { IntelligenceResult } from './intelligenceResult';
import { IntelligenceSession } from './intelligenceSession';
import { requirementAnalyzer } from './requirementAnalyzer';
import { featureRecommendationEngine } from './featureRecommendationEngine';
import { technologyRecommendationEngine } from './technologyRecommendationEngine';
import type { ProjectIntelligenceModel } from './projectIntelligence';
import { useIntelligenceStore } from '../stores/intelligenceStore';
import { 
  emitAnalysisStarted, 
  emitAnalysisCompleted, 
  emitAnalysisFailed,
  emitRecommendationGenerated
} from '../events/workspaceEvents';

export class IntelligenceManager {
  
  public async analyzeRequirements(request: IntelligenceRequest): Promise<IntelligenceResult> {
    const session = new IntelligenceSession(request.context.workspaceId);
    session.state = 'Analyzing';
    
    useIntelligenceStore.getState().setActiveSession(session);
    emitAnalysisStarted({ sessionId: session.id, workspaceId: request.context.workspaceId });
    
    session.log('Starting Requirement Analysis...');
    const startTime = Date.now();

    try {
      // 1. Analyze Core Requirements
      const profiles = requirementAnalyzer.analyze(request.rawRequirements);
      
      // 2. Generate Recommendations
      const featureRecs = featureRecommendationEngine.recommend(profiles.businessProfile);
      const techRecs = technologyRecommendationEngine.recommend(profiles.technicalProfile);

      const intelligence: ProjectIntelligenceModel = {
        ...profiles,
        recommendations: {
          features: featureRecs,
          technologies: techRecs
        }
      };

      // 3. Diagnostics Validation
      const warnings: string[] = [];
      const errors: string[] = [];

      if (intelligence.businessProfile.businessType === 'Unknown Business') {
        warnings.push('Business type could not be confidently determined.');
      }

      const diagnostics = { warnings, errors };

      session.state = 'Completed';
      session.endTime = Date.now();
      
      const response = { intelligence, diagnostics };
      
      useIntelligenceStore.getState().addHistory({ request, response, timestamp: Date.now() });
      emitRecommendationGenerated({ sessionId: session.id, recommendations: intelligence.recommendations });
      emitAnalysisCompleted({ sessionId: session.id, workspaceId: request.context.workspaceId });

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      emitAnalysisFailed({ sessionId: session.id, errors: [e.message] });
      return {
        success: false,
        errors: [e.message],
        durationMs: Date.now() - startTime
      };
    }
  }
}

export const intelligenceManager = new IntelligenceManager();
