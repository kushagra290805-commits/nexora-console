import type { GenerationContext } from './generationContext';
import type { GenerationResult } from './generationResult';
import { generationDiagnostics } from './generationDiagnostics';
import { GENERATOR_REGISTRY } from './registry/generatorRegistry';
import { ReactGenerator } from './frameworks/reactGenerator';
import { NextGenerator } from './frameworks/nextGenerator';
import { OdooWebsiteGenerator } from './frameworks/odooWebsiteGenerator';

// Register built-in generators
GENERATOR_REGISTRY.register('react', new ReactGenerator());
GENERATOR_REGISTRY.register('nextjs', new NextGenerator());
GENERATOR_REGISTRY.register('odoo', new OdooWebsiteGenerator());

export const generationPipeline = {
  execute: (context: GenerationContext): GenerationResult => {
    // 1. Diagnostics
    const diagnostics = generationDiagnostics.validateContext(context);
    
    if (!diagnostics.valid) {
      return {
        success: false,
        diagnostics,
        rootDirectory: null,
        manifest: context.manifest,
        generatedAt: new Date().toISOString()
      };
    }

    // 2. Find Generator
    const generator = GENERATOR_REGISTRY.get(context.architecture.frontendFramework);
    if (!generator) {
      diagnostics.errors.push(`Generator not found for framework: ${context.architecture.frontendFramework}`);
      return {
        success: false,
        diagnostics,
        rootDirectory: null,
        manifest: context.manifest,
        generatedAt: new Date().toISOString()
      };
    }

    // 3. Generate
    try {
      const rootDir = generator.generate(context);
      
      return {
        success: true,
        diagnostics,
        rootDirectory: rootDir,
        manifest: context.manifest,
        generatedAt: new Date().toISOString()
      };
    } catch (err: any) {
      diagnostics.errors.push(`Generation failed: ${err.message}`);
      return {
        success: false,
        diagnostics,
        rootDirectory: null,
        manifest: context.manifest,
        generatedAt: new Date().toISOString()
      };
    }
  }
};
