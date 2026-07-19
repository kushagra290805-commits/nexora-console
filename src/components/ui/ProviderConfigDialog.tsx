import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { X, CheckCircle, AlertCircle, RefreshCw, Eye, EyeOff, Shield } from 'lucide-react';
import { useGetProvider, useSaveProvider, useTestProvider } from '../../hooks/queries/useAIOperations';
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
  const [apiKey, setApiKey] = useState('');
  const [defaultModel, setDefaultModel] = useState('');
  const [fallbackModel, setFallbackModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [testDetails, setTestDetails] = useState<string>('');

  const { data: providerData, isLoading } = useGetProvider(providerId || '');
  const saveProvider = useSaveProvider();
  const testProvider = useTestProvider();

  const meta = PROVIDER_META[providerId || ''];

  useEffect(() => {
    if (providerData && isOpen) {
      setApiKey(providerData.api_key || '');
      setDefaultModel(providerData.default_model || '');
      setFallbackModel(providerData.fallback_model || '');
      setBaseUrl(providerData.base_url || '');
      setTestResult(null);
      setTestDetails('');
    }
  }, [providerData, isOpen]);

  if (!isOpen || !providerId || !meta) return null;

  const handleSave = async () => {
    try {
      await saveProvider.mutateAsync({
        providerId,
        data: { api_key: apiKey, default_model: defaultModel, fallback_model: fallbackModel, base_url: baseUrl },
      });
      toast.success(`${meta.name} configuration saved securely`);
      onClose();
    } catch {
      toast.error('Failed to save configuration');
    }
  };

  const handleTest = async () => {
    // Save first with latest key
    try {
      await saveProvider.mutateAsync({
        providerId,
        data: { api_key: apiKey, default_model: defaultModel, fallback_model: fallbackModel, base_url: baseUrl },
      });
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

  const hasKey = apiKey && !apiKey.startsWith('●');
  const hasExistingKey = providerData?.is_configured;

  return (
    <div className="nx-dialog-overlay" onClick={onClose}>
      <div className="nx-dialog nx-provider-dialog animate-scale-up" onClick={e => e.stopPropagation()}>
        <div className="nx-dialog-header">
          <div>
            <h2 className="nx-dialog-title">Configure {meta.name}</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
              <Shield size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              Credentials are encrypted at rest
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
            {/* API Key */}
            <div className="nx-form-group">
              <label className="nx-form-label">
                API Key {hasExistingKey ? <span className="nx-badge nx-badge-success">Configured</span> : <span className="nx-badge nx-badge-warning">Not set</span>}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="nx-input"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder={hasExistingKey ? '●●●●●●●● (leave blank to keep existing)' : providerId === 'openrouter' ? 'sk-or-...' : 'r8_...'}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)' }}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span className="nx-form-hint">
                {providerId === 'openrouter'
                  ? 'Get your key at openrouter.ai → Settings → API Keys'
                  : 'Get your token at replicate.com → Account → API Tokens'}
              </span>
            </div>

            {/* Default Model */}
            <div className="nx-form-row">
              <div className="nx-form-group">
                <label className="nx-form-label">Default Model</label>
                <select className="nx-select" value={defaultModel} onChange={e => setDefaultModel(e.target.value)}>
                  <option value="">Select model...</option>
                  {meta.modelOptions.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              {meta.fields.includes('fallback_model') && (
                <div className="nx-form-group">
                  <label className="nx-form-label">Fallback Model</label>
                  <select className="nx-select" value={fallbackModel} onChange={e => setFallbackModel(e.target.value)}>
                    <option value="">None</option>
                    {meta.modelOptions.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Base URL (OpenRouter only) */}
            {meta.fields.includes('base_url') && (
              <div className="nx-form-group">
                <label className="nx-form-label">Base URL <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(optional override)</span></label>
                <input
                  type="text"
                  className="nx-input"
                  value={baseUrl}
                  onChange={e => setBaseUrl(e.target.value)}
                  placeholder="https://openrouter.ai/api/v1"
                />
              </div>
            )}

            {/* Test result */}
            {testResult && (
              <div className={`nx-alert ${testResult === 'success' ? 'nx-alert--success' : 'nx-alert--error'}`}>
                {testResult === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                <div>
                  <strong>{testResult === 'success' ? 'Connection successful!' : 'Connection failed'}</strong>
                  {testDetails && <p style={{ margin: '2px 0 0', fontSize: '12px', opacity: 0.8 }}>{testDetails}</p>}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="nx-dialog-footer nx-flex-between">
          <Button
            variant="secondary"
            onClick={handleTest}
            disabled={(!hasKey && !hasExistingKey) || testProvider.isPending || saveProvider.isPending}
          >
            {testProvider.isPending
              ? <RefreshCw size={16} className="nx-spin nx-mr-2" />
              : <CheckCircle size={16} className="nx-mr-2" />}
            Test Connection
          </Button>
          <div className="nx-flex-center nx-gap-3">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={(!hasKey && !hasExistingKey) || saveProvider.isPending}
            >
              {saveProvider.isPending ? <RefreshCw size={16} className="nx-spin nx-mr-2" /> : null}
              Save Configuration
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
