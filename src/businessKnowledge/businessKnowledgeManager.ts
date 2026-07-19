import type { BusinessKnowledgeRequest } from './businessKnowledgeRequest';
import type { BusinessKnowledgeResult } from './businessKnowledgeResult';
import { BusinessKnowledgeSession } from './businessKnowledgeSession';
import { businessDiscoveryEngine } from './businessDiscoveryEngine';
import { assetDiscoveryEngine } from './assetDiscoveryEngine';
import { normalizationEngine } from './normalizationEngine';
import { verificationEngine } from './verificationEngine';
import { contentEnrichmentEngine } from './contentEnrichmentEngine';
import { imageQualityEngine } from './imageQualityEngine';
import type { BusinessKnowledgeModel } from './businessKnowledgeModel';
import { useBusinessKnowledgeStore } from '../stores/businessKnowledgeStore';
import { 
  emitBusinessDiscoveryStarted, 
  emitBusinessDiscoveryCompleted,
  emitBusinessVerified,
  emitBusinessEnriched,
  emitImageAnalysisCompleted 
} from '../events/workspaceEvents';

export class BusinessKnowledgeManager {
  public async discoverBusiness(request: BusinessKnowledgeRequest): Promise<BusinessKnowledgeResult> {
    const session = new BusinessKnowledgeSession(request.context.workspaceId);
    session.state = 'Discovering';
    useBusinessKnowledgeStore.getState().setActiveSession(session.id);
    
    const startTime = Date.now();

    try {
      emitBusinessDiscoveryStarted({ sessionId: session.id, providers: request.providersToUse || [] });

      // 1. Discovery
      const rawData = await businessDiscoveryEngine.discover(request.context, request.providersToUse);
      const rawAssets = await assetDiscoveryEngine.discover(request.context, request.providersToUse);
      
      emitBusinessDiscoveryCompleted({ sessionId: session.id });

      // 2. Normalization
      session.state = 'Normalizing';
      const normalizedData = normalizationEngine.normalize(rawData);

      // 3. Verification
      session.state = 'Verifying';
      const verifiedFields = verificationEngine.verify(normalizedData);
      emitBusinessVerified({ sessionId: session.id });

      // 4. Enrichment
      session.state = 'Enriching';
      const enrichedContent = contentEnrichmentEngine.enrich(verifiedFields);
      emitBusinessEnriched({ sessionId: session.id });

      // 5. Image Analysis
      session.state = 'AnalyzingImages';
      const evaluatedAssets = imageQualityEngine.evaluate(rawAssets);
      emitImageAnalysisCompleted({ sessionId: session.id, assetCount: evaluatedAssets.length });

      // 6. Build Model
      const model: BusinessKnowledgeModel = {
        id: `bkm-${Date.now()}`,
        name: verifiedFields.name,
        description: verifiedFields.description,
        categories: verifiedFields.categories,
        website: verifiedFields.website,
        contacts: {
          phone: verifiedFields.phone,
          email: verifiedFields.email,
          whatsapp: verifiedFields.whatsapp
        },
        location: {
          address: verifiedFields.address,
          coordinates: verifiedFields.coordinates
        },
        openingHours: verifiedFields.openingHours,
        services: verifiedFields.services,
        products: verifiedFields.products,
        reviewsSummary: verifiedFields.reviewsSummary,
        socialLinks: {
          facebook: verifiedFields.facebook,
          instagram: verifiedFields.instagram,
          linkedin: verifiedFields.linkedin
        },
        assets: evaluatedAssets,
        enrichedContent,
        sourceMetadata: {
          discoveredAt: new Date().toISOString(),
          providersUsed: request.providersToUse || ['all']
        }
      };

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        model,
        diagnostics: { warnings: [], errors: [] }
      };

      useBusinessKnowledgeStore.getState().completeSession(session.id, response);

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useBusinessKnowledgeStore.getState().failSession(session.id, e.message);
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const businessKnowledgeManager = new BusinessKnowledgeManager();
