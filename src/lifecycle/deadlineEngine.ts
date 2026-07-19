export interface Deadline {
  id: string;
  projectId: string;
  name: string;
  dueDate: string; // ISO String
}

export class DeadlineEngine {
  public checkDeadlines(deadlines: Deadline[]): { overdue: Deadline[], approaching: Deadline[] } {
    const now = new Date().getTime();
    const overdue: Deadline[] = [];
    const approaching: Deadline[] = [];

    deadlines.forEach(d => {
      const due = new Date(d.dueDate).getTime();
      const diff = due - now;

      if (diff < 0) {
        overdue.push(d);
      } else if (diff < 3 * 24 * 60 * 60 * 1000) { // 3 days warning
        approaching.push(d);
      }
    });

    return { overdue, approaching };
  }
}

export const deadlineEngine = new DeadlineEngine();
