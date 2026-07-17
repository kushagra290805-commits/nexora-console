import React from 'react';
import type { Session } from '../../../types/session';
import { DataTable } from '../../../components/ui/DataTable';
import { StatusBadge } from '../../../components/feedback/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';

interface RecentSessionsProps {
  sessions: Session[];
}

export const RecentSessions: React.FC<RecentSessionsProps> = ({ sessions }) => {
  return (
    <Card className="flex-1 min-w-[300px]">
      <CardHeader>
        <CardTitle>Recent Sessions</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={sessions}
          columns={[
            { key: 'projectId', header: 'Project ID' },
            { key: 'environment', header: 'Env' },
            { 
              key: 'status', 
              header: 'Status', 
              render: (s) => <StatusBadge status={s.status} />
            },
          ]}
        />
      </CardContent>
    </Card>
  );
};
