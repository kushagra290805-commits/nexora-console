import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProviderConfigDialog } from '../components/ui/ProviderConfigDialog';
import { useProviders } from '../hooks/queries/useAIOperations';
import { CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';

type SettingsSection = 'general' | 'providers' | 'integrations' | 'notifications';

export const Settings = () => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const { data: providers, isLoading: providersLoading, refetch: refetchProviders } = useProviders();

  const navItems: { key: SettingsSection; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'providers', label: 'AI Providers' },
    { key: 'integrations', label: 'Integrations' },
    { key: 'notifications', label: 'Notifications' },
  ];

  const handleProviderClose = () => {
    setSelectedProvider(null);
    refetchProviders();
  };

  return (
    <div className="nx-settings animate-fade-in">
      <div className="nx-page-header">
        <h1 className="nx-page-title">Workspace Settings</h1>
        <p className="nx-page-subtitle">Configure your Nexora workspace, AI providers, and integrations.</p>
      </div>

      <div className="nx-settings-layout">
        <div className="nx-settings-sidebar">
          {navItems.map(item => (
            <button
              key={item.key}
              className={`nx-settings-nav-item ${activeSection === item.key ? 'nx-settings-nav-item--active' : ''}`}
              onClick={() => setActiveSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="nx-settings-content">
          {/* General */}
          {activeSection === 'general' && (
            <Card className="nx-settings-section">
              <h3 className="nx-settings-section-title">Appearance</h3>
              <div className="nx-settings-form-group">
                <label className="nx-settings-label">Theme</label>
                <select className="nx-settings-select">
                  <option>Dark (Default)</option>
                  <option>Light</option>
                  <option>System</option>
                </select>
              </div>
              <div className="nx-settings-form-group">
                <label className="nx-settings-label">Backend API URL</label>
                <input
                  className="nx-input"
                  defaultValue="http://localhost:8000"
                  readOnly
                  style={{ opacity: 0.7 }}
                />
                <span className="nx-form-hint">FastAPI BFF endpoint (proxy via Vite in development)</span>
              </div>
            </Card>
          )}

          {/* AI Providers */}
          {activeSection === 'providers' && (
            <div>
              <Card className="nx-settings-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 className="nx-settings-section-title" style={{ margin: 0 }}>AI Providers</h3>
                  <Button variant="ghost" size="sm" onClick={() => refetchProviders()} disabled={providersLoading}>
                    <RefreshCw size={14} className={providersLoading ? 'nx-spin' : ''} />
                  </Button>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  Configure API keys for AI providers. Credentials are encrypted and stored securely on the backend.
                </p>
                <div className="nx-settings-list">
                  {[
                    {
                      id: 'openrouter',
                      name: 'OpenRouter',
                      desc: 'Unified API for 100+ LLMs — GPT-4o, Claude, Llama, Gemini',
                    },
                    {
                      id: 'replicate',
                      name: 'Replicate',
                      desc: 'Image & video generation — SDXL, Flux, Stable Video Diffusion',
                    },
                  ].map(provider => {
                    const config = Array.isArray(providers) ? providers.find((p: any) => p.provider_id === provider.id) : null;
                    const isConfigured = config?.is_configured;
                    return (
                      <div key={provider.id} className="nx-settings-list-item">
                        <div className="nx-settings-item-info">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h4 className="nx-settings-item-title">{provider.name}</h4>
                            {isConfigured
                              ? <CheckCircle size={14} className="nx-text-success" />
                              : <AlertCircle size={14} style={{ color: 'var(--text-tertiary)' }} />}
                          </div>
                          <p className="nx-settings-item-desc">{provider.desc}</p>
                          {isConfigured && config?.default_model && (
                            <p style={{ fontSize: '11px', color: 'var(--accent)', marginTop: '2px' }}>
                              Model: {config.default_model}
                            </p>
                          )}
                        </div>
                        <Button
                          variant={isConfigured ? 'secondary' : 'primary'}
                          onClick={() => setSelectedProvider(provider.id)}
                        >
                          {isConfigured ? 'Reconfigure' : 'Configure'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* Integrations */}
          {activeSection === 'integrations' && (
            <Card className="nx-settings-section">
              <h3 className="nx-settings-section-title">Integrations</h3>
              <div className="nx-settings-list">
                <div className="nx-settings-list-item">
                  <div className="nx-settings-item-info">
                    <h4 className="nx-settings-item-title">Odoo ERP</h4>
                    <p className="nx-settings-item-desc">Connected via XML-RPC through the Nexora BFF</p>
                    <p style={{ fontSize: '11px', color: 'var(--success)', marginTop: '4px' }}>
                      <CheckCircle size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      Auto-configured via backend settings
                    </p>
                  </div>
                  <Button variant="secondary" disabled>Connected</Button>
                </div>
                <div className="nx-settings-list-item">
                  <div className="nx-settings-item-info">
                    <h4 className="nx-settings-item-title">GitHub / Git</h4>
                    <p className="nx-settings-item-desc">Version control for builder sessions and deployments</p>
                  </div>
                  <Button variant="secondary" disabled>Coming Soon</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Notifications */}
          {activeSection === 'notifications' && (
            <Card className="nx-settings-section">
              <h3 className="nx-settings-section-title">Notifications</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                Notification configuration will be available in a future release.
              </p>
            </Card>
          )}
        </div>
      </div>

      <ProviderConfigDialog
        providerId={selectedProvider}
        isOpen={!!selectedProvider}
        onClose={handleProviderClose}
      />
    </div>
  );
};
