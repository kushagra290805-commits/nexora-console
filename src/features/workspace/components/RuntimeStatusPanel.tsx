import React from 'react';
import type { Session } from '../../../types/session';
import { Activity, Server, Shield, Link, Database } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';

interface RuntimeStatusPanelProps {
  session: Session;
}

export const RuntimeStatusPanel: React.FC<RuntimeStatusPanelProps> = ({ session }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
      <div className="nx-ide-panel-header">
        <Server size={14} /> Runtime Status
      </div>
      
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Activity size={12} /> Lifecycle
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-primary)', textTransform: 'capitalize' }}>
            {session.status}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Server size={12} /> State
          </span>
          <Badge variant="outline" className={session.runtimeState === 'running' ? 'border-success text-success' : 'border-secondary text-secondary'}>
            {session.runtimeState}
          </Badge>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={12} /> Health
          </span>
          <span style={{ fontSize: '12px', color: session.runtimeHealth === 'healthy' ? 'var(--success)' : session.runtimeHealth === 'degraded' ? 'var(--warning)' : 'var(--text-primary)', textTransform: 'capitalize' }}>
            {session.runtimeHealth || 'Unknown'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Database size={12} /> Configuration
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
            {session.builderConfigurationName || 'None'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Link size={12} /> Services
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            PostgreSQL, Redis
          </span>
        </div>

      </div>
    </div>
  );
};
