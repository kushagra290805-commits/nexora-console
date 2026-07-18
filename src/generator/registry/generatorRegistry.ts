import type { GenerationContext } from '../generationContext';
import type { VirtualDirectory } from '../filesystem/virtualDirectory';

export interface IFrameworkGenerator {
  generate(context: GenerationContext): VirtualDirectory;
}

class GeneratorRegistry {
  private generators: Map<string, IFrameworkGenerator> = new Map();

  register(framework: string, generator: IFrameworkGenerator) {
    this.generators.set(framework, generator);
  }

  get(framework: string): IFrameworkGenerator | undefined {
    return this.generators.get(framework);
  }
}

export const GENERATOR_REGISTRY = new GeneratorRegistry();
