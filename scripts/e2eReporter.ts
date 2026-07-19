import * as fs from 'fs';
import * as path from 'path';

export interface E2EEventLog {
  timestamp: number;
  engine: string;
  action: string;
  details: string;
}

export interface E2EStateTransition {
  timestamp: number;
  from: string;
  to: string;
  trigger: string;
}

export interface E2EReportData {
  startTime: number;
  endTime: number;
  events: E2EEventLog[];
  transitions: E2EStateTransition[];
  coverage: Record<string, boolean>;
  failures: string[];
  healthScore: number;
}

export class E2EReporter {
  public static generateReport(data: E2EReportData) {
    const reportPath = path.resolve(process.cwd(), 'e2e_verification_report.md');
    
    const duration = data.endTime - data.startTime;
    
    let md = `# Phase 10Y: End-to-End System Verification Report

## Overall System Health Score: **${data.healthScore}/100**
**Total Execution Time:** ${duration}ms

### Coverage Summary
`;

    for (const [engine, passed] of Object.entries(data.coverage)) {
      md += `- ${passed ? '✅' : '❌'} **${engine}**\n`;
    }

    if (data.failures.length > 0) {
      md += `\n### ⚠️ Failed Assertions\n`;
      data.failures.forEach(f => md += `- ${f}\n`);
    } else {
      md += `\n### 🎉 No Failed Assertions\nAll failure injections were successfully caught and recovered by the Operations Engine.\n`;
    }

    md += `\n### Engine Invocation & Sequence Timeline
\`\`\`mermaid
sequenceDiagram
    participant CLI as Test Runner
    participant Life as Lifecycle
    participant Gen as Generator
    participant Ops as Operations
    participant Collab as Collaboration
    participant Infra as Infrastructure

`;

    // Filter events to only major invocations for sequence diagram
    const seqEvents = data.events.filter(e => e.action === 'Start' || e.action === 'Fail' || e.action === 'Recover');
    seqEvents.forEach(e => {
      let part = 'CLI';
      if (e.engine.includes('Lifecycle')) part = 'Life';
      if (e.engine.includes('Generat')) part = 'Gen';
      if (e.engine.includes('Operat')) part = 'Ops';
      if (e.engine.includes('Collab')) part = 'Collab';
      if (e.engine.includes('Infra')) part = 'Infra';
      
      let color = '';
      if (e.action === 'Fail') color = ' --x ';
      else if (e.action === 'Recover') color = ' -) ';
      else color = ' ->> ';

      md += `    CLI${color}${part}: ${e.details}\n`;
    });

    md += `\`\`\`\n\n`;

    md += `### State Transition Timeline
| Time (+ms) | Previous State | Trigger Event | New State |
|---|---|---|---|
`;

    data.transitions.forEach(t => {
      md += `| +${t.timestamp - data.startTime}ms | ${t.from} | ${t.trigger} | ${t.to} |\n`;
    });

    md += `\n### Detailed Event Log
| Time (+ms) | Engine | Action | Details |
|---|---|---|---|
`;

    data.events.forEach(e => {
      md += `| +${e.timestamp - data.startTime}ms | **${e.engine}** | ${e.action} | ${e.details} |\n`;
    });

    fs.writeFileSync(reportPath, md);
    console.log(`\nE2E Report successfully generated at ${reportPath}`);
  }
}
