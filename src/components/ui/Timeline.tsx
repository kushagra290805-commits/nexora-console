import type { ReactNode } from 'react';

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  status?: 'completed' | 'current' | 'upcoming' | 'error';
  icon?: ReactNode;
  time?: string;
}

export interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

export const Timeline = ({ items, className = '' }: TimelineProps) => {
  return (
    <div className={`nx-timeline ${className}`}>
      {items.map((item) => (
        <div key={item.id} className="nx-timeline__item">
          <div className={`nx-timeline__dot nx-timeline__dot--${item.status || 'upcoming'}`}>
            {item.icon}
          </div>
          <div className="nx-timeline__content">
            <h4 className="nx-timeline__title">{item.title}</h4>
            {item.description && <p className="nx-timeline__desc">{item.description}</p>}
            {item.time && <span className="nx-timeline__time">{item.time}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};
