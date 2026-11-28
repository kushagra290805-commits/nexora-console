import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { StatusChip } from '../../components/ui/StatusChip';
import { Briefcase, Activity, CheckCircle, Zap, RefreshCw, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useDashboard } from '../../hooks/queries/useDashboard';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { useEffect } from 'react';

export const Dashboard = () => {
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useDashboard();
  const { connected, systemHealth, connect, recentEvents } = useWebSocketStore();

  useEffect(() => {
    connect();
  }, [connect]);

  const stats = data?.stats;
  const recentActivity = data?.recentActivity || recentEvents.slice(0, 5);

  if (error) return (
    <div className="nx-dashboard animate-fade-in">
      <div className="nx-empty-state nx-py-12">
        <AlertCircle size={48} className="text-danger opacity-50 nx-mb-4" />
        <h3 className="nx-empty-title">Dashboard Unavailable</h3>
        <p className="nx-empty-desc">Could not connect to the Nexora API.</p>
        <button className="nx-btn nx-btn-secondary nx-mt-4" onClick={() => refetch()}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    </div>
  );


  return (
    <div className="nx-dashboard animate-fade-in">
      {/* Connection status banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '12px',
        color: connected ? 'var(--success)' : 'var(--text-tertiary)',
        marginBottom: '16px'
      }}>
        {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
        {connected ? 'Live — Connected to Nexora API' : 'Connecting to live events...'}
        {systemHealth?.odooConnected !== undefined && (
          <span style={{ marginLeft: '8px', color: systemHealth.odooConnected ? 'var(--success)' : 'var(--danger)' }}>
            • Odoo: {systemHealth.odooConnected ? 'Connected' : 'Disconnected'}
          </span>
        )}
      </div>

      <div className="nx-dashboard-stats">
        <Card className="nx-stat-card">
          <div className="nx-stat-info">
            <p className="nx-stat-label">Active Projects</p>
            {isLoading ? (
              <div className="nx-skeleton nx-mt-1" style={{ width: '40px', height: '24px' }} />
            ) : (
              <h3 className="nx-stat-value">
                {stats?.activeProjects !== null && stats?.activeProjects !== undefined ? stats.activeProjects : '--'}
              </h3>
            )}
          </div>
          <div className="nx-stat-icon nx-stat-icon--blue">
            <Briefcase size={20} />
          </div>
        </Card>

        <Card className="nx-stat-card">
          <div className="nx-stat-info">
            <p className="nx-stat-label">Active Sessions</p>
            {isLoading ? (
              <div className="nx-skeleton nx-mt-1" style={{ width: '40px', height: '24px' }} />
            ) : (
              <h3 className="nx-stat-value">
                {stats?.activeSessions !== null && stats?.activeSessions !== undefined
                  ? stats.activeSessions
                  : (systemHealth?.runningJobs !== undefined ? systemHealth.runningJobs : '--')}
              </h3>
            )}
          </div>
          <div className="nx-stat-icon nx-stat-icon--yellow">
            <Activity size={20} />
          </div>
        </Card>

        <Card className="nx-stat-card">
          <div className="nx-stat-info">
            <p className="nx-stat-label">Templates</p>
            {isLoading ? (
              <div className="nx-skeleton nx-mt-1" style={{ width: '40px', height: '24px' }} />
            ) : (
              <h3 className="nx-stat-value">
                {stats?.totalTemplates !== null && stats?.totalTemplates !== undefined ? stats.totalTemplates : '--'}
              </h3>
            )}
          </div>
          <div className="nx-stat-icon nx-stat-icon--purple">
            <CheckCircle size={20} />
          </div>
        </Card>

        <Card className="nx-stat-card">
          <div className="nx-stat-info">
            <p className="nx-stat-label">Odoo Service Status</p>
            {isLoading ? (
              <div className="nx-skeleton nx-mt-1" style={{ width: '60px', height: '24px' }} />
            ) : (
              <h3 className={`nx-stat-value ${(stats?.odooConnected ?? systemHealth?.odooConnected) ? 'nx-text-success' : 'nx-text-danger'}`}>
                {(stats?.odooConnected ?? systemHealth?.odooConnected) ? 'Connected' : 'Disconnected'}
              </h3>
            )}
          </div>
          <div className="nx-stat-icon nx-stat-icon--green">
            <CheckCircle size={20} />
          </div>
        </Card>
      </div>

      <div className="nx-dashboard-grid">
        <div className="nx-dashboard-main">
          <Card className="nx-card-panel">
            <div className="nx-panel-header">
              <h2 className="nx-panel-title">Recent Activity</h2>
              <button onClick={() => navigate(ROUTES.PRIVATE.PROJECTS)} className="nx-btn-link">
                View Projects
              </button>
            </div>
            <div className="nx-activity-feed">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="nx-activity-item">
                    <div className="nx-activity-dot" style={{ background: 'var(--border)' }} />
                    <div className="nx-activity-content">
                      <div className="nx-skeleton" style={{ width: '60%', height: '16px', marginBottom: '8px' }} />
                      <div className="nx-skeleton" style={{ width: '40%', height: '12px' }} />
                    </div>
                  </div>
                ))
              ) : recentActivity.length === 0 ? (
                <p className="nx-empty-state" style={{ padding: '24px' }}>No recent activity from Odoo.</p>
              ) : (
                (recentActivity as any[]).map((evt: any, idx: number) => (
                  <div key={idx} className="nx-activity-item">
                    <div className="nx-activity-dot" />
                    <div className="nx-activity-content">
                      <p className="nx-activity-type">{evt.title || evt.type}</p>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {evt.status && <StatusChip status={evt.status} />}
                        <p className="nx-activity-time">
                          {evt.timestamp ? new Date(evt.timestamp).toLocaleString() : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="nx-dashboard-side">
          <Card className="nx-card-panel">
            <h2 className="nx-panel-title nx-panel-title--icon">
              <Zap size={18} className="nx-text-warning" />
              Quick Navigation
            </h2>
            <div className="nx-quick-nav" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
              {[
                { label: 'Projects', path: ROUTES.PRIVATE.PROJECTS, desc: `${stats?.activeProjects ?? 0} active` },
                { label: 'Builder Sessions', path: ROUTES.PRIVATE.SESSIONS, desc: `${stats?.activeSessions ?? 0} running` },
                { label: 'Templates', path: ROUTES.PRIVATE.TEMPLATES, desc: `${stats?.totalTemplates ?? 0} available` },
                { label: 'AI Operations', path: '/ai-operations', desc: 'Live monitoring' },
                { label: 'Settings', path: ROUTES.PRIVATE.SETTINGS, desc: 'Configure providers' },
              ].map(({ label, path, desc }) => (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className="nx-quick-nav-item"
                  style={{
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{label}</span>
                  <span style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>{desc}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
