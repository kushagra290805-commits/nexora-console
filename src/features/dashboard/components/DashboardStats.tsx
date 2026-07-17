import React from 'react';
import { StatsCard } from '../../../components/ui/StatsCard';
import type { DashboardStats as StatsType } from '../../../types/dashboard';
import { Briefcase, LayoutTemplate, Activity, Cpu } from 'lucide-react';

interface DashboardStatsProps {
  stats: StatsType;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ stats }) => {
  return (
    <div className="flex gap-4 flex-wrap w-full">
      <StatsCard
        title="Active Projects"
        value={stats.activeProjects}
        icon={Briefcase}
        trend="+2 this week"
        trendUp={true}
      />
      <StatsCard
        title="Templates"
        value={stats.totalTemplates}
        icon={LayoutTemplate}
      />
      <StatsCard
        title="Active Sessions"
        value={stats.activeSessions}
        icon={Activity}
      />
      <StatsCard
        title="CPU Usage"
        value={`${stats.cpuUsage}%`}
        icon={Cpu}
        trend="Normal"
        trendUp={true}
      />
    </div>
  );
};
