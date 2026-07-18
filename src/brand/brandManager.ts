import type { BrandRequest } from './brandRequest';
import type { BrandResult } from './brandResult';
import { BrandSession } from './brandSession';
import { brandIdentityEngine } from './brandIdentityEngine';
import { designTokenEngine } from './designTokenEngine';
import { componentStyleEngine } from './componentStyleEngine';
import { accessibilityEngine } from './accessibilityEngine';
import { useBrandStore } from '../stores/brandStore';
import { 
  emitBrandGenerationStarted, 
  emitBrandGenerated, 
  emitDesignTokensGenerated,
  emitBrandGenerationFailed
} from '../events/workspaceEvents';

export class BrandManager {
  public async generateBrand(request: BrandRequest): Promise<BrandResult> {
    const session = new BrandSession(request.context.workspaceId);
    session.state = 'Generating';
    
    useBrandStore.getState().setActiveBrand(session);
    emitBrandGenerationStarted({ sessionId: session.id, workspaceId: request.context.workspaceId });
    
    const startTime = Date.now();

    try {
      const intel = request.context.projectIntelligence;
      const overrideStyle = request.selectedStyle;

      // 1. Brand Identity
      const identity = brandIdentityEngine.generate(intel, overrideStyle);
      
      // 2. Design Tokens
      const tokens = designTokenEngine.generate(intel, overrideStyle);
      emitDesignTokensGenerated({ sessionId: session.id, tokens });

      // 3. Component Styles
      const componentStyles = componentStyleEngine.generate(tokens);

      // 4. Accessibility
      const accessibility = accessibilityEngine.validateAndRecommend(tokens);

      // 5. Diagnostics
      const warnings: string[] = [];
      const errors: string[] = [];
      if (!intel) warnings.push('Generated without active Project Intelligence context.');

      const response = { identity, tokens, componentStyles, accessibility, diagnostics: { warnings, errors } };
      
      session.state = 'Completed';
      session.endTime = Date.now();
      
      useBrandStore.getState().addHistory({ request, response, timestamp: session.endTime });
      emitBrandGenerated({ sessionId: session.id, response });

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      emitBrandGenerationFailed({ sessionId: session.id, errors: [e.message] });
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const brandManager = new BrandManager();
