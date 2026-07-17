import React from 'react';
import { PageLayout } from '../../components/layout/PageLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { useDashboard } from '../../hooks/queries/useDashboard';
import { DashboardStats } from './components/DashboardStats';
import { RecentProjects } from './components/RecentProjects';
import { RecentSessions } from './components/RecentSessions';

export const Dashboard: React.FC = () => {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <PageLayout>
        <PageHeader title="Dashboard" />
        <LoadingSkeleton />
      </PageLayout>
    );
  }

  if (error || !data) {
    return (
      <PageLayout>
        <PageHeader title="Dashboard" />
        <div className="text-red-500">Failed to load dashboard data.</div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageHeader title="Dashboard" description="Overview of your workspace and active sessions." />
      <div className="flex flex-col gap-6">
        <DashboardStats stats={data.stats} />
        <div className="flex gap-6 flex-wrap">
          <RecentProjects projects={data.recentProjects} />
          <RecentSessions sessions={data.recentSessions} />
        </div>
      </div>
    </PageLayout>
  );
};
