export interface PipelinePhase {
  id: string;
  name: string;
  dependencies: string[];
  execute: (sharedContext: Map<string, any>) => Promise<any>;
}

class PipelineRegistry {
  private phases = new Map<string, PipelinePhase>();

  public register(phase: PipelinePhase) {
    this.phases.set(phase.id, phase);
  }

  public get(id: string): PipelinePhase | undefined {
    return this.phases.get(id);
  }

  public list(): PipelinePhase[] {
    return Array.from(this.phases.values());
  }
}

export const PIPELINE_REGISTRY = new PipelineRegistry();
