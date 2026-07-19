import { eventBus } from '../events/eventBus';
import { useOperationsStore } from '../stores/operationsStore';
import { operationsManager } from './operationsManager';

export class EventSubscriptionEngine {
  public subscribeToAll() {
    eventBus.on('ITEM_APPROVED', (payload: any) => {
      console.log(`[EventSubscriptionEngine] Caught Event: ITEM_APPROVED`);
      const event = { type: 'ItemApproved', payload };
      useOperationsStore.getState().logCaughtEvent(event as any);
      operationsManager.processEvent(event as any);
    });
    eventBus.on('GENERATION_FAILED', (payload: any) => {
      console.log(`[EventSubscriptionEngine] Caught Event: GENERATION_FAILED`);
      const event = { type: 'GenerationFailed', payload };
      useOperationsStore.getState().logCaughtEvent(event as any);
      operationsManager.processEvent(event as any);
    });
    eventBus.on('MILESTONE_COMPLETED', (payload: any) => {
      console.log(`[EventSubscriptionEngine] Caught Event: MILESTONE_COMPLETED`);
      const event = { type: 'MilestoneCompleted', payload };
      useOperationsStore.getState().logCaughtEvent(event as any);
      operationsManager.processEvent(event as any);
    });
  }
}

export const eventSubscriptionEngine = new EventSubscriptionEngine();
