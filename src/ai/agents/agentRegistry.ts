export interface AIAgent {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  defaultPromptId: string;
}

class AgentRegistry {
  private agents = new Map<string, AIAgent>();

  register(agent: AIAgent) {
    this.agents.set(agent.id, agent);
  }

  get(id: string): AIAgent | undefined {
    return this.agents.get(id);
  }

  list(): AIAgent[] {
    return Array.from(this.agents.values());
  }
}

export const AGENT_REGISTRY = new AgentRegistry();

// Register specialized foundational agents
AGENT_REGISTRY.register({
  id: 'agent-architecture',
  name: 'Architecture Agent',
  description: 'Analyzes client requirements to define project architectures and capability graphs.',
  capabilities: ['architecture-planning', 'capability-resolution'],
  defaultPromptId: 'architecture-planner'
});

AGENT_REGISTRY.register({
  id: 'agent-builder',
  name: 'Builder Agent',
  description: 'Proposes and executes mutations to the Builder Document structure.',
  capabilities: ['canvas-mutation', 'component-selection'],
  defaultPromptId: 'builder-agent'
});

AGENT_REGISTRY.register({
  id: 'agent-content',
  name: 'Content Agent',
  description: 'Generates optimized, contextual content for components.',
  capabilities: ['copywriting', 'asset-selection'],
  defaultPromptId: 'content-generator'
});

AGENT_REGISTRY.register({
  id: 'agent-documentation',
  name: 'Documentation Agent',
  description: 'Generates inline code documentation and architectural decision records.',
  capabilities: ['documentation', 'adr-generation'],
  defaultPromptId: 'docs-generator'
});

AGENT_REGISTRY.register({
  id: 'agent-review',
  name: 'Code Review Agent',
  description: 'Analyzes generated output or builder states for anti-patterns.',
  capabilities: ['linting', 'security-review', 'accessibility-check'],
  defaultPromptId: 'code-reviewer'
});
