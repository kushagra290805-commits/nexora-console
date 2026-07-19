import { Timeline } from '../../../components/ui/Timeline';
import { Check, Clock, AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

const LIFECYCLE_STAGES = [
  'Lead',
  'Discovery',
  'Planning',
  'Generation',
  'Review',
  'Revision',
  'Approval',
  'Deployment',
  'Maintenance',
  'Archived'
];

interface LifecycleTimelineProps {
  currentState: string;
}

export const LifecycleTimeline = ({ currentState }: LifecycleTimelineProps) => {
  const currentIndex = LIFECYCLE_STAGES.indexOf(currentState);

  const items = LIFECYCLE_STAGES.map((stage, idx) => {
    let status: 'completed' | 'current' | 'upcoming' | 'error' = 'upcoming';
    let icon: ReactNode = null;

    if (idx < currentIndex) {
      status = 'completed';
      icon = <Check size={14} />;
    } else if (idx === currentIndex) {
      status = 'current';
      icon = <Clock size={14} />;
    }

    if (currentState === 'Cancelled' && idx === currentIndex) {
      status = 'error';
      icon = <AlertCircle size={14} />;
    }

    return {
      id: stage,
      title: stage,
      status,
      icon
    };
  });

  return (
    <Timeline items={items} />
  );
};
