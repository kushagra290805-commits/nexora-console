import type { OrchestrationSession } from './orchestrationSession';

export class ResultAggregator {
  public aggregate(session: OrchestrationSession): any {
    const result: any = {};
    for (const [key, value] of session.sharedContext.entries()) {
      result[key] = value;
    }
    return result;
  }
}

export const resultAggregator = new ResultAggregator();
