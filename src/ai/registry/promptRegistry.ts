export interface PromptTemplate {
  id: string;
  version: string;
  category: string;
  content: string;
  variables: string[];
}

class PromptRegistry {
  private templates = new Map<string, PromptTemplate>();

  register(template: PromptTemplate) {
    this.templates.set(`${template.id}@${template.version}`, template);
  }

  get(id: string, version: string = 'latest'): PromptTemplate | undefined {
    // Basic lookup, would implement actual latest resolution in production
    return this.templates.get(`${id}@${version}`);
  }

  render(id: string, version: string, variables: Record<string, string>): string {
    const template = this.get(id, version);
    if (!template) throw new Error(`Prompt template ${id}@${version} not found`);
    
    let rendered = template.content;
    for (const variable of template.variables) {
      if (variables[variable] !== undefined) {
        rendered = rendered.replace(new RegExp(`{{${variable}}}`, 'g'), variables[variable]);
      }
    }
    return rendered;
  }
}

export const PROMPT_REGISTRY = new PromptRegistry();

// Foundational Prompts
PROMPT_REGISTRY.register({
  id: 'architecture-planner',
  version: '1.0',
  category: 'architecture',
  content: 'You are the Nexora Architecture Planner. Based on the requirements: {{requirements}}, generate an architecture.',
  variables: ['requirements']
});

PROMPT_REGISTRY.register({
  id: 'builder-agent',
  version: '1.0',
  category: 'builder',
  content: 'You are the Nexora Builder Agent. Given the context {{context}}, suggest node mutations.',
  variables: ['context']
});
