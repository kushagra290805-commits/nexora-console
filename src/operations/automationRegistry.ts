import type { AutomationRule } from './automationRuleEngine';

class AutomationRegistry {
  private rules = new Map<string, AutomationRule>();

  public register(rule: AutomationRule) {
    this.rules.set(rule.id, rule);
  }

  public getRule(id: string): AutomationRule | undefined {
    return this.rules.get(id);
  }

  public getAllRules(): AutomationRule[] {
    return Array.from(this.rules.values());
  }

  public enableRule(id: string) {
    const rule = this.rules.get(id);
    if (rule) rule.enabled = true;
  }

  public disableRule(id: string) {
    const rule = this.rules.get(id);
    if (rule) rule.enabled = false;
  }
}

export const AUTOMATION_REGISTRY = new AutomationRegistry();
