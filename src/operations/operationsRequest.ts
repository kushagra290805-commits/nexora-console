import type { OperationsContext } from './operationsContext';

export interface OperationsRequest {
  id: string;
  context: OperationsContext;
  action: 'ExecuteAutomation' | 'RetryAutomation' | 'DisableAutomation' | 'EnableAutomation';
  payload: any; // Context-dependent payload based on action (e.g. event name, automation ID)
}
