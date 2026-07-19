export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Blocked';
  dependencies: string[];
}

export class MilestoneEngine {
  public completeMilestone(milestoneId: string, currentMilestones: Milestone[]): Milestone[] {
    const milestone = currentMilestones.find(m => m.id === milestoneId);
    if (!milestone) throw new Error(`Missing Milestone: ${milestoneId}`);

    // Check dependencies
    const pendingDeps = milestone.dependencies.filter(depId => 
      currentMilestones.some(m => m.id === depId && m.status !== 'Completed')
    );

    if (pendingDeps.length > 0) {
      throw new Error(`Cannot complete milestone ${milestoneId} because dependencies are not met: ${pendingDeps.join(', ')}`);
    }

    return currentMilestones.map(m => m.id === milestoneId ? { ...m, status: 'Completed' } : m);
  }

  public getCompletionPercentage(currentMilestones: Milestone[]): number {
    if (currentMilestones.length === 0) return 0;
    const completed = currentMilestones.filter(m => m.status === 'Completed').length;
    return Math.round((completed / currentMilestones.length) * 100);
  }
}

export const milestoneEngine = new MilestoneEngine();
