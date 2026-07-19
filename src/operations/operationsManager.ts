import type { OperationsRequest } from './operationsRequest';
import type { OperationsResult } from './operationsResult';
import { OperationsSession } from './operationsSession';
import { AUTOMATION_REGISTRY } from './automationRegistry';
import { automationRuleEngine } from './automationRuleEngine';
import { actionExecutionEngine } from './actionExecutionEngine';
import type { WorkspaceEvent } from '../events/workspaceEvents';
import { useOperationsStore } from '../stores/operationsStore';
import { 
  emitAutomationTriggered,
  emitAutomationCompleted,
  emitAutomationFailed,
  emitActionExecuted
} from '../events/workspaceEvents';

export class OperationsManager {
  public async handleRequest(request: OperationsRequest): Promise<OperationsResult> {
    const session = new OperationsSession(request.context.workspaceId);
    useOperationsStore.getState().setActiveSession(session.id);
    
    const startTime = Date.now();

    try {
      let resultData: any = {};
      let actionId = `act-${Date.now()}`;

      switch (request.action) {
        case 'EnableAutomation':
          AUTOMATION_REGISTRY.enableRule(request.payload.automationId);
          resultData = { enabled: true };
          break;

        case 'DisableAutomation':
          AUTOMATION_REGISTRY.disableRule(request.payload.automationId);
          resultData = { enabled: false };
          break;

        case 'ExecuteAutomation':
          // Manual trigger bypassing event bus for direct testing/execution
          const event: WorkspaceEvent = request.payload.event;
          const rules = automationRuleEngine.evaluateRules(event, AUTOMATION_REGISTRY.getAllRules());
          
          const executionResults = [];
          
          for (const rule of rules) {
            emitAutomationTriggered({ sessionId: session.id, ruleId: rule.id });
            session.log(`Rule Triggered: ${rule.name}`);
            
            let ruleSuccess = true;
            for (const action of rule.actions) {
              const payload = action.payloadBuilder(event);
              const success = await actionExecutionEngine.executeAction(action.type, payload, session);
              if (success) {
                emitActionExecuted({ sessionId: session.id, ruleId: rule.id, actionType: action.type });
              } else {
                ruleSuccess = false;
                useOperationsStore.getState().queueRetry({ ruleId: rule.id, action });
                break;
              }
            }
            
            if (ruleSuccess) {
              emitAutomationCompleted({ sessionId: session.id, ruleId: rule.id });
            } else {
              emitAutomationFailed({ sessionId: session.id, ruleId: rule.id, errors: ['Action failed'] });
            }
            executionResults.push({ ruleId: rule.id, success: ruleSuccess });
          }

          resultData = { executionResults };
          break;

        case 'RetryAutomation':
          const store = useOperationsStore.getState();
          const retryItem = store.retryQueue.shift(); // take first
          if (retryItem) {
            session.log(`Retrying Rule: ${retryItem.ruleId}`);
            // Mock retry
            resultData = { retriedRuleId: retryItem.ruleId, success: true };
          } else {
            resultData = { success: false, reason: 'Retry Queue Empty' };
          }
          break;

        default:
          throw new Error(`Unsupported action: ${request.action}`);
      }

      session.state = 'Completed';
      session.endTime = Date.now();

      const response = {
        actionId,
        success: true,
        data: resultData,
        diagnostics: { warnings: [], errors: [] }
      };

      useOperationsStore.getState().completeSession(session.id, response);

      return {
        success: true,
        response,
        durationMs: Date.now() - startTime
      };

    } catch (e: any) {
      session.state = 'Failed';
      session.endTime = Date.now();
      useOperationsStore.getState().failSession(session.id, e.message);
      
      return { success: false, errors: [e.message], durationMs: Date.now() - startTime };
    }
  }

  // Hook for EventSubscriptionEngine in real scenarios
  public async processEvent(event: WorkspaceEvent) {
    // In production, this runs asynchronously off the event bus.
    const request: OperationsRequest = {
      id: `evt-${Date.now()}`,
      context: { workspaceId: 'sys', timestamp: Date.now() },
      action: 'ExecuteAutomation',
      payload: { event }
    };
    await this.handleRequest(request);
  }
}

export const operationsManager = new OperationsManager();
