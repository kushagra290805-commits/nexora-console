import { previewRuntime } from '../preview/previewRuntime';
import { useBuilderStore } from '../stores/builderStore';
import type { PreviewContext } from '../preview/previewContext';
import { generationPipeline } from '../generator/generationPipeline';

export const previewCommands = {
  startPreview: async () => {
    const state = useBuilderStore.getState();
    if (!state.activeArchitecture || !state.activeDocument || !state.activeManifest) {
      console.error('Cannot start preview: Missing workspace state.');
      return;
    }

    const generationContext = {
      architecture: state.activeArchitecture,
      document: state.activeDocument,
      manifest: state.activeManifest,
      resolvedCapabilities: []
    };

    const genResult = generationPipeline.execute(generationContext);
    
    if (!genResult.success || !genResult.rootDirectory) {
      console.error('Generation failed before preview:', genResult.diagnostics.errors);
      return;
    }

    const previewContext: PreviewContext = {
      id: state.activeManifest.metadata.id,
      framework: state.activeArchitecture.frontendFramework,
      virtualRoot: genResult.rootDirectory
    };

    await previewRuntime.start(previewContext);
  },

  stopPreview: async () => {
    await previewRuntime.stop();
  },

  refreshPreview: async () => {
    const state = useBuilderStore.getState();
    if (!state.activeArchitecture || !state.activeDocument || !state.activeManifest) return;

    const generationContext = {
      architecture: state.activeArchitecture,
      document: state.activeDocument,
      manifest: state.activeManifest,
      resolvedCapabilities: []
    };

    const genResult = generationPipeline.execute(generationContext);
    
    if (!genResult.success || !genResult.rootDirectory) {
      console.error('Generation failed during refresh:', genResult.diagnostics.errors);
      return;
    }

    const previewContext: PreviewContext = {
      id: state.activeManifest.metadata.id,
      framework: state.activeArchitecture.frontendFramework,
      virtualRoot: genResult.rootDirectory
    };

    await previewRuntime.refresh(previewContext);
  }
};
