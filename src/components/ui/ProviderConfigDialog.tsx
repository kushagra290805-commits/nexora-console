import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { X, CheckCircle, AlertCircle, RefreshCw, Shield, ExternalLink } from 'lucide-react';
import { useGetProvider, useTestProvider, useOdooSettingsUrl } from '../../hooks/queries/useAIOperations';
import toast from 'react-hot-toast';

interface ProviderConfigDialogProps {
  providerId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const PROVIDER_META: Record<string, { name: string; fields: string[]; modelOptions: string[] }> = {
  openrouter: {
    name: 'OpenRouter',
    fields: ['api_key', 'default_model', 'fallback_model', 'base_url'],
    modelOptions: [
      'gpt-4o', 'gpt-4o-mini', 'claude-3-5-sonnet', 'claude-3-haiku',
      'meta-llama/llama-3.1-70b-instruct', 'mistralai/mixtral-8x7b-instruct',
      'google/gemini-flash-1.5', 'deepseek/deepseek-chat',
    ],
  },
  replicate: {
    name: 'Replicate',
    fields: ['api_key', 'default_model'],
    modelOptions: [
      'stability-ai/sdxl', 'black-forest-labs/flux-schnell',
      'stability-ai/stable-video-diffusion', 'lucataco/flux-dev-lora',
    ],
  },
};

export const ProviderConfigDialog: React.FC<ProviderConfigDialogProps> = ({ providerId, isOpen, onClose }) => {
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [testDetails, setTestDetails] = useState<string>('');

  const { data: providerData, isLoading } = useGetProvider(providerId || '');
  const { data: settingsUrlData } = useOdooSettingsUrl();
  const testProvider = useTestProvider();

  const meta = PROVIDER_META[providerId || ''];

  useEffect(() => {
    if (providerData && isOpen) {
      setTestResult(null);
      setTestDetails('');
    }
  }, [providerData, isOpen]);

  if (!isOpen || !providerId || !meta) return null;

  const handleTest = async () => {
    try {
      const result = await testProvider.mutateAsync(providerId);
      setTestResult('success');
      if (result.label) setTestDetails(`Account: ${result.label}`);
      else if (result.username) setTestDetails(`User: ${result.username}`);
      else setTestDetails('Connection verified');
    } catch (err: any) {
      setTestResult('error');
      setTestDetails(err.response?.data?.detail || 'Connection failed');
    }
  };

  const handleOpenOdooSettings = () => {
    if (settingsUrlData?.url) {
      window.open(settingsUrlData.url, '_blank');
    } else {
      toast.error('Odoo Settings URL is not available');
    }
  };

  const hasExistingKey = providerData?.is_configured;

  return (
    <div className="nx-dialog-overlay" onClick={onClose}>
      <div className="nx-dialog nx-provider-dialog animate-scale-up" onClick={e => e.stopPropagation()}>
        <div className="nx-dialog-header">
          <div>
            <h2 className="nx-dialog-title">{meta.name} Details</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
              <Shield size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              Configuration is centrally managed in Odoo
            </p>
          </div>
          <button className="nx-dialog-close" onClick={onClose}><X size={20} /></button>
        </div>

        {isLoading ? (
          <div className="nx-dialog-content" style={{ padding: '32px', textAlign: 'center' }}>
            <RefreshCw size={24} className="nx-spin" />
          </div>
        ) : (
          <div className="nx-dialog-content">
            <div className="nx-form-group">
              <label className="nx-form-label">
                API Key Status
              </label>
              <div style={{ marginTop: '8px' }}>
                {hasExistingKey ? (
                  <span className="nx-badge nx-badge-success">Configured & Encrypted</span>
                ) : (
                  <span className="nx-badge nx-badge-warning">Not Set</span>
                )}
              </div>
            </div>

            <div className="nx-form-row">
              <div className="nx-form-group">
                <label className="nx-form-label">Default Model</label>
                <div style={{ padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: '6px', fontSize: '13px', color: 'var(--text-primary)' }}>
                  {providerData?.default_model || 'None'}
                </div>
              </div>
              {meta.fields.includes('fallback_model') && (
                <div className="nx-form-group">
                  <label className="nx-form-label">Fallback Model</label>
                  <div style={{ padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: '6px', fontSize: '13px', color: 'var(--text-primary)' }}>
                    {providerData?.fallback_model || 'None'}
                  </div>
                </div>
              )}
            </div>

            {meta.fields.includes('base_url') && (
              <div className="nx-form-group">
                <label className="nx-form-label">Base URL Override</label>
                <div style={{ padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: '6px', fontSize: '13px', color: 'var(--text-primary)' }}>
                  {providerData?.base_url || 'Default'}
                </div>
              </div>
            )}

            <div className="nx-form-group" style={{ marginTop: '24px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', color: 'var(--text-primary)' }}>Connection Health</h4>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-tertiary)' }}>Test connectivity with current key</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleTest} disabled={!hasExistingKey || testProvider.isPending}>
                  {testProvider.isPending ? <RefreshCw size={14} className="nx-spin" /> : 'Test Connection'}
                </Button>
              </div>

              {testResult && (
                <div style={{ marginTop: '12px', padding: '8px 12px', background: testResult === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {testResult === 'success' ? <CheckCircle size={16} className="text-success" /> : <AlertCircle size={16} className="text-danger" />}
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: testResult === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                      {testResult === 'success' ? 'Connection Successful' : 'Connection Failed'}
                    </div>
                    {testDetails && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{testDetails}</div>}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="nx-dialog-footer">
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button variant="primary" onClick={handleOpenOdooSettings}>
            Open Odoo Settings <ExternalLink size={14} style={{ marginLeft: '6px' }} />
          </Button>
        </div>
      </div>
    </div>
  );
};
