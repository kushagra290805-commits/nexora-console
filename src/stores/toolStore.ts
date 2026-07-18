import { create } from 'zustand';
import type { ToolExecution, ToolExecutionState } from '../tools/toolExecution';
import type { ToolResult } from '../tools/toolResult';

export interface ToolHistoryEntry {
  execution: ToolExecution;
  result: ToolResult;
  timestamp: number;
}

interface ToolStoreState {
  executions: Record<string, ToolExecution>;
  history: ToolHistoryEntry[];

  addExecution: (execution: ToolExecution) => void;
  updateExecutionState: (executionId: string, state: ToolExecutionState) => void;
  addToHistory: (entry: { execution: ToolExecution; result: ToolResult }) => void;
}

export const useToolStore = create<ToolStoreState>((set) => ({
  executions: {},
  history: [],

  addExecution: (execution) => set((state) => ({
    executions: { ...state.executions, [execution.request.id]: execution }
  })),

  updateExecutionState: (executionId, executionState) => set((state) => {
    const execution = state.executions[executionId];
    if (!execution) return state;
    execution.state = executionState;
    return { executions: { ...state.executions, [executionId]: execution } };
  }),

  addToHistory: (entry) => set((state) => ({
    history: [{ ...entry, timestamp: Date.now() }, ...state.history]
  }))
}));
