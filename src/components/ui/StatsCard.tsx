import React from 'react';
import { Card, CardContent } from './Card';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
}

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, trend, trendUp }) => {
  return (
    <Card className="flex-1 min-w-[200px]">
      <CardContent className="p-4 flex flex-col gap-2">
        <div className="flex justify-between items-center text-text-secondary">
          <span className="text-sm font-medium">{title}</span>
          <Icon size={18} />
        </div>
        <div className="text-2xl font-bold text-text-primary">{value}</div>
        {trend && (
          <div className={`text-xs font-medium ${trendUp ? 'text-green-500' : 'text-red-500'}`}>
            {trend}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
