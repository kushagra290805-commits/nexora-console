import type { AIContext } from './aiContext';

export type TaskCategory = 'Architecture Analysis' | 'Content Generation' | 'Component Suggestion' | 'Code Review' | 'Requirement Analysis' | 'Documentation';

export interface PlannedTask {
  categoryId: TaskCategory;
  agentId: string;
  proposedPrompt: string;
}

export class TaskPlanner {
  public plan(userRequest: string, _context: AIContext): PlannedTask[] {
    const tasks: PlannedTask[] = [];

    // Trivial heuristic routing for foundational phase
    const req = userRequest.toLowerCase();
    
    if (req.includes('architecture') || req.includes('requirements')) {
      tasks.push({
        categoryId: 'Architecture Analysis',
        agentId: 'agent-architecture',
        proposedPrompt: userRequest
      });
    } else if (req.includes('content') || req.includes('text') || req.includes('write')) {
      tasks.push({
        categoryId: 'Content Generation',
        agentId: 'agent-content',
        proposedPrompt: userRequest
      });
    } else if (req.includes('review') || req.includes('check')) {
      tasks.push({
        categoryId: 'Code Review',
        agentId: 'agent-review',
        proposedPrompt: userRequest
      });
    } else {
      // Default to Builder Agent
      tasks.push({
        categoryId: 'Component Suggestion',
        agentId: 'agent-builder',
        proposedPrompt: userRequest
      });
    }

    return tasks;
  }
}

export const taskPlanner = new TaskPlanner();
