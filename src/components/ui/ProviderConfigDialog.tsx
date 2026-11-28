import { useEffect, useState } from 'react';
import { Button } from './Button';
import { X } from 'lucide-react';
import { useGetProvider, useSaveProvider, useTestProvider } from '../../hooks/queries/useAIOperations';
import { useAuthStore } from '../../stores/authStore';

interface Props { providerId: string | null; isOpen: boolean; onClose: () => void; }

export const ProviderConfigDialog = ({ providerId, isOpen, onClose }: Props) => {
  const admin = useAuthStore(s => ['admin', 'super_admin'].includes(s.user?.role || ''));
  const { data, isLoading, isError } = useGetProvider(isOpen ? providerId || '' : '');
  const save = useSaveProvider();
  const test = useTestProvider();
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [message, setMessage] = useState('');
  useEffect(() => { setValues({}); setMessage(''); }, [providerId, isOpen]);
  if (!isOpen || !providerId) return null;
  const change = (key: string, value: string | boolean) => setValues(v => ({ ...v, [key]: value }));
  const submit = async () => {
    try {
      await save.mutateAsync({ providerId, values });
      setValues({});
      setMessage('Configuration saved. Blank credentials preserved; explicit Clear removes stored credentials.');
    } catch (error: any) { setMessage(error.response?.data?.detail || 'Save failed'); }
    finally { save.reset(); }
  };
  const check = async () => {
    try {
      const result = await test.mutateAsync(providerId);
      setMessage(`${result.health_state}: ${result.label || result.error || ''}`);
    } catch { setMessage('Diagnostic unavailable'); }
  };
  return <div className="nx-dialog-overlay" onClick={onClose}>
    <div className="nx-dialog nx-provider-dialog" role="dialog" aria-modal="true" aria-labelledby="provider-config-title" onClick={e => e.stopPropagation()}>
      <div className="nx-dialog-header"><h2 id="provider-config-title">{data?.name || providerId} configuration</h2><button aria-label="Close" className="nx-dialog-close" onClick={onClose}><X size={20} /></button></div>
      <div className="nx-dialog-content">
        {isLoading ? <p role="status">Loading configuration…</p> : isError ? <p role="alert">Configuration unavailable. Check the Console API and Odoo connection.</p> : <>
          <p>Managed in Console · persisted in the shared Odoo registry.</p>
          {!admin && <p>Read-only. Provider administrator access is required to make changes.</p>}
          <h3>Credentials and configuration</h3>
          {['api_key', ...(providerId === 'ai_credits' ? ['management_key'] : [])].map(key => {
            const management = key === 'management_key';
            const overridden = management && data?.management_key_source === 'environment';
            const present = management ? data?.has_management_key : data?.has_api_key;
            const source = management ? data?.management_key_source : data?.inference_key_source;
            const encrypted = management ? data?.management_key_encrypted : data?.inference_key_encrypted;
            const stored = source === 'protected_stored';
            const sourceLabel = source === 'environment' ? 'Environment override' : stored ? 'Odoo registry' : source === 'absent' ? 'Not configured' : 'Unknown';
            const encryptionLabel = overridden ? 'Not reported for environment credentials' : stored && encrypted === true ? 'Encrypted' : stored && encrypted === false ? 'Legacy plaintext' : 'Unknown';
            return <div className="nx-form-group" key={key}>
              <label className="nx-form-label" htmlFor={key}>{management ? 'Management API credential (akm-…)' : 'Inference credential'}</label>
              <p>{present ? 'Configured' : 'Not configured'} · Source: {sourceLabel}</p>
              {present && <p>Encryption at rest: {encryptionLabel}.</p>}
              {present && stored && encrypted === false && <p>Legacy {management ? 'management' : 'inference'} credential; replacement encrypts it.</p>}
              {overridden && <p role="status">AICREDITS_MANAGEMENT_KEY takes precedence over NEXORA_AICREDITS_MANAGEMENT_KEY, then stored configuration. Remove the deployment override before replacing or clearing it here.</p>}
              {admin && <><input id={key} className="nx-input" type="password" autoComplete="new-password" value={String(values[key] || '')}
                disabled={overridden || Boolean(values[`clear_${key}`]) || save.isPending}
                placeholder="Leave blank to preserve; enter a new credential to replace" onChange={e => change(key, e.target.value)} />
                <label><input type="checkbox" checked={Boolean(values[`clear_${key}`])} disabled={overridden || save.isPending}
                  onChange={e => { change(`clear_${key}`, e.target.checked); change(key, ''); }} /> Clear stored credential when saving</label></>}
            </div>;
          })}
          <p>Management access uses wallet:read, usage:read and transactions:read. Saving does not call inference.</p>
          <h3>Supervisor / Executor routing</h3>
          <p>Options come from the active provider catalog. Catalog metadata does not prove runtime model availability.</p>
          {(['default_model', 'executor_model', 'supervisor_model'] as const).map(key => <div className="nx-form-group" key={key}>
            <label htmlFor={key} className="nx-form-label">{key.replaceAll('_', ' ')}</label>
            <select id={key} className="nx-input" disabled={!admin || save.isPending} value={String(values[key] ?? data?.[key] ?? '')} onChange={e => change(key, e.target.value)}>
              <option value="" disabled>Not assigned</option>
              {(data?.permitted_models || []).map((m: any) => <option key={m.id} value={m.model_id}>{m.model_id}</option>)}
            </select>
          </div>)}
          {(data?.permitted_models || []).filter((m: any) => [values.default_model ?? data?.default_model, values.executor_model ?? data?.executor_model, values.supervisor_model ?? data?.supervisor_model].includes(m.model_id)).map((m: any) => <p key={m.id}>
            {m.model_id} — catalog-advertised capabilities: {['tool_calling', 'vision', 'json', 'reasoning'].filter(c => m[`supports_${c}`]).join(', ') || 'No capability metadata'}. Runtime capability untested.
          </p>)}
          <div className="nx-form-group"><label><input type="checkbox" disabled={!admin || save.isPending} checked={Boolean(values.is_active ?? data?.is_active)} onChange={e => change('is_active', e.target.checked)} /> Provider enabled</label></div>
          <p>API URL: {data?.base_url || 'Provider default'}</p>
          <h3>Runtime evidence</h3>
          <p>{data?.health_state} · Last check: {data?.last_checked || 'Never'}</p>
          <p>Tested operation: {data?.tested_operation || 'None'}. Inference/model capability remains untested by a connectivity check.</p>
          <p>Observed capabilities: {(data?.observed_capabilities || []).join(', ') || 'None'}</p>
          {data?.last_error && <p role="alert">{data.last_error}</p>}
          {admin && <Button variant="secondary" disabled={test.isPending || save.isPending || !data?.has_api_key} onClick={check}>Run read-only check</Button>}
        </>}
        {message && <p role="status">{message}</p>}
      </div>
      <div className="nx-dialog-footer"><Button variant="secondary" onClick={onClose}>Close</Button>
        {admin && <Button onClick={submit} disabled={isLoading || isError || save.isPending || !Object.keys(values).length}>{save.isPending ? 'Saving…' : 'Save / Replace / Clear'}</Button>}
      </div>
    </div>
  </div>;
};
