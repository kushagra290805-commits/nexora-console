import type { CompositionRequest } from './compositionRequest';
import type { CompositionResult } from './compositionResult';
import { CompositionSession } from './compositionSession';
import { projectComposer } from './projectComposer';
import { assemblyEngine } from './assemblyEngine';
import { buildValidator } from './buildValidator';
import { useCompositionStore } from '../stores/compositionStore';
import { 
  emitCompositionStarted, 
  emitCompositionCompleted,
  emitAssemblyStarted,
  emitAssemblyCompleted,
  emitAssemblyValidationFailed
} from '../events/workspaceEvents';

export class CompositionManager {
  public async composeProject(request: CompositionRequest): Promise<CompositionResult> {
    const session = new CompositionSession(request.context.workspaceId);
    session.state = 'Composing';
    
    useCompositionStore.getState().setActiveComposition(session.id);
    emitCompositionStarted({ sessionId: session.id, workspaceId: request.context.workspaceId });
    
    const startTime = Date.now();
    const exportProfile = request.exportProfile || 'react';

    try {
      // 1. Compose Graph
      const graph = projectComposer.compose(request.context);
      emitCompositionCompleted({ sessionId: session.id, nodeCount: graph.nodes.size });

      // 2. Validate Graph before assembly
      const validationErrors = buildValidator.validate(graph, exportProfile);
      if (validationErrors.length > 0) {
        emitAssemblyValidationFailed({ sessionId: session.id, errors: validationErrors });
        throw new Error(`Validation failed: ${validationErrors.join(' | ')}`);
      }

      // 3. Assemble Project
      session.state = 'Assembling';
      emitAssemblyStarted({ sessionId: session.id, profile: exportProfile });

      const { manifestPath, metadata } = assemblyEngine.assemble(request.context, graph, exportProfile);

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        graph,
        manifestPath,
        metadata,
        exportProfile,
        diagnostics: { warnings: [], errors: [] }
      };

      useCompositionStore.getState().completeComposition(session.id, response);
      emitAssemblyCompleted({ sessionId: session.id, manifestPath });

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useCompositionStore.getState().failComposition(session.id, e.message);
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }
}

export const compositionManager = new CompositionManager();
