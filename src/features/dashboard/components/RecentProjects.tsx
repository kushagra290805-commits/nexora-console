import React from 'react';
import type { Project } from '../../../types/project';
import { DataTable } from '../../../components/ui/DataTable';
import { StatusBadge } from '../../../components/feedback/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';

interface RecentProjectsProps {
  projects: Project[];
}

export const RecentProjects: React.FC<RecentProjectsProps> = ({ projects }) => {
  return (
    <Card className="flex-1 min-w-[300px]">
      <CardHeader>
        <CardTitle>Recent Projects</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={projects}
          columns={[
            { key: 'name', header: 'Name' },
            { 
              key: 'status', 
              header: 'Status', 
              render: (p) => <StatusBadge status={p.status} />
            },
          ]}
        />
      </CardContent>
    </Card>
  );
};
