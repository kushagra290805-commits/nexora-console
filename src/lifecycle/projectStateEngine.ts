export type ProjectState = 
  | 'Lead'
  | 'Discovery'
  | 'Planning'
  | 'Generation'
  | 'Review'
  | 'Revision'
  | 'Approval'
  | 'Deployment'
  | 'Maintenance'
  | 'Archived'
  | 'Cancelled';

export class ProjectStateEngine {
  private validTransitions: Record<ProjectState, ProjectState[]> = {
    'Lead': ['Discovery', 'Cancelled'],
    'Discovery': ['Planning', 'Cancelled'],
    'Planning': ['Generation', 'Cancelled'],
    'Generation': ['Review', 'Cancelled'],
    'Review': ['Revision', 'Approval', 'Cancelled'],
    'Revision': ['Review', 'Cancelled'],
    'Approval': ['Deployment', 'Cancelled'],
    'Deployment': ['Maintenance', 'Cancelled'],
    'Maintenance': ['Archived', 'Cancelled'],
    'Archived': [],
    'Cancelled': []
  };

  public canTransition(currentState: ProjectState, nextState: ProjectState): boolean {
    return this.validTransitions[currentState]?.includes(nextState) || false;
  }

  public validateTransition(currentState: ProjectState, nextState: ProjectState) {
    if (!this.canTransition(currentState, nextState)) {
      throw new Error(`Invalid Transition: Cannot move from ${currentState} to ${nextState}`);
    }
  }
}

export const projectStateEngine = new ProjectStateEngine();
