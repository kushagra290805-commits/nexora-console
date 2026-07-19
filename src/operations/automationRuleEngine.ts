import type { WorkspaceEvent } from '../events/workspaceEvents';

export interface AutomationRule {
  id: string;
  name: string;
  triggerEvent: string; // The event type, e.g. 'ItemApproved'
  priority: number;
  enabled: boolean;
  retryPolicy: { maxRetries: number; delayMs: number };
  condition: (event: WorkspaceEvent) => boolean;
  actions: Array<{ type: string; payloadBuilder: (event: WorkspaceEvent) => any }>;
}

export class AutomationRuleEngine {
  public evaluateRules(event: WorkspaceEvent, rules: AutomationRule[]): AutomationRule[] {
    return rules
      .filter(rule => rule.enabled && rule.triggerEvent === event.type && rule.condition(event))
      .sort((a, b) => b.priority - a.priority);
  }
}

export const automationRuleEngine = new AutomationRuleEngine();
