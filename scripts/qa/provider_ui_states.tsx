import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import assert from 'node:assert/strict';
import { ProviderConfigDialog } from '../../src/components/ui/ProviderConfigDialog';
import { AICreditsAccountPanel } from '../../src/components/ui/AICreditsAccountPanel';
import { useAuthStore } from '../../src/stores/authStore';

// SSR reads Zustand initial state; use the explicitly seeded test state.

let count = 0;
function render(Component: React.ReactNode, data: [unknown[], unknown][] = [], errorKey?: unknown[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity }, mutations: { retry: false } } });
  for (const [key, value] of data) client.setQueryData(key, value);
  if (errorKey) client.getQueryCache().build(client, { queryKey: errorKey }).setState({ status: 'error', error: new Error('offline') });
  const html = renderToStaticMarkup(<QueryClientProvider client={client}>{Component}</QueryClientProvider>);
  client.clear();
  count++;
  return html;
}
useAuthStore.setState({ user: { username: 'test', display_name: 'Test', role: 'admin' } });
useAuthStore.getInitialState().user = useAuthStore.getState().user;
const dialog = <ProviderConfigDialog providerId="ai_credits" isOpen onClose={() => {}} />;
assert.match(render(dialog), /Loading configuration/);
assert.match(render(dialog, [], ['ai:providers', 'ai_credits']), /Configuration unavailable/);
const provider = { name: 'AICredits', has_management_key: true, management_key_source: 'environment', has_api_key: false, permitted_models: [], health_state: 'configured_untested' };
const success = render(dialog, [[['ai:providers', 'ai_credits'], provider]]);
assert.match(success, /type="password"/);
assert.match(success, /Save \/ Replace \/ Clear/);
assert.match(success, /deployment override/);
assert.doesNotMatch(success, /openai\/gpt/);
const legacy = render(dialog, [[['ai:providers', 'ai_credits'], { ...provider, has_api_key: true, inference_key_source: 'protected_stored', inference_key_encrypted: false }]]);
assert.match(legacy, /Source: Odoo registry/);
assert.match(legacy, /Encryption at rest: Legacy plaintext/);
assert.match(legacy, /Legacy inference credential; replacement encrypts it/);
assert.doesNotMatch(legacy, /protected_stored/);
const encrypted = render(dialog, [[['ai:providers', 'ai_credits'], { ...provider, has_api_key: true, inference_key_source: 'protected_stored', inference_key_encrypted: true }]]);
assert.match(encrypted, /Encryption at rest: Encrypted/);
assert.doesNotMatch(encrypted, /Legacy inference credential/);
const unknownEncryption = render(dialog, [[['ai:providers', 'ai_credits'], { ...provider, has_api_key: true, inference_key_source: 'protected_stored' }]]);
assert.match(unknownEncryption, /Encryption at rest: Unknown/);
assert.doesNotMatch(unknownEncryption, /Legacy inference credential/);
const overridden = render(dialog, [[['ai:providers', 'ai_credits'], { ...provider, management_key_encrypted: true }]]);
assert.match(overridden, /Source: Environment override/);
assert.match(overridden, /Encryption at rest: Not reported for environment credentials/);
assert.doesNotMatch(overridden, /Encryption at rest: Encrypted/);
const absent = render(dialog, [[['ai:providers', 'ai_credits'], { ...provider, has_management_key: false, management_key_source: 'absent', has_api_key: false }]]);
assert.match(absent, /Source: Not configured/);
assert.doesNotMatch(absent, /Legacy (inference|management) credential/);
useAuthStore.setState({ user: { username: 'dev', display_name: 'Developer', role: 'developer' } });
useAuthStore.getInitialState().user = useAuthStore.getState().user;
const readonly = render(dialog, [[['ai:providers', 'ai_credits'], provider]]);
assert.doesNotMatch(readonly, /type="password"/);
assert.doesNotMatch(readonly, /Save \/ Replace \/ Clear/);
assert.match(readonly, /Read-only/);
const panel = <AICreditsAccountPanel onConfigure={() => {}} />;
assert.match(render(panel), /Loading/);
assert.match(render(panel, [[['ai:aicredits:wallet', false], { configured: false, error: 'MISSING_MANAGEMENT_KEY' }]]), /Configure a management credential/);
const stale = render(panel, [[['ai:aicredits:wallet', false], { configured: true, balance: 0, currency: 'INR', is_stale: true, cached_at: '2026-10-23', error: 'TIMEOUT' }]]);
assert.match(stale, /STALE cached data/);
assert.match(stale, /TIMEOUT/);
assert.match(stale, /Balance: 0 INR/);
assert.match(stale, /Tokens: Unavailable/);
const liveShape = render(panel, [
  [['ai:aicredits:stats', 7, false], { source: 'aicredits_management_api', total_tokens: 7, reported_cost: 1.25, cost_currency: null }],
  [['ai:aicredits:models', 7, false], { source: 'aicredits_management_api', items: [{ model: 'observed', total_tokens: null, cost_inr: null, reported_cost: 2, cost_currency: null }] }],
]);
assert.match(liveShape, /Provider-reported cost: 1.25/);
assert.match(liveShape, /Unspecified by provider/);
assert.match(liveShape, /INR: Unavailable/);
assert.match(liveShape, /reported cost/);
console.log(`${count} frontend render-state checks passed`);
