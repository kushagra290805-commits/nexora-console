export class RiskEngine {
  public detectRisks(projectState: any): string[] {
    const risks: string[] = [];

    if (projectState.overdueDeadlines > 0) {
      risks.push(`Overdue Deadline: ${projectState.overdueDeadlines} items past due.`);
    }

    if (projectState.blockedMilestones > 0) {
      risks.push(`Blocked State: ${projectState.blockedMilestones} milestones blocked.`);
    }

    if (projectState.missingApprovals) {
      risks.push(`Missing Approval: Cannot proceed without client sign-off.`);
    }

    return risks;
  }
}

export const riskEngine = new RiskEngine();
