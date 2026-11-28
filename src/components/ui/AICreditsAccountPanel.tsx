import { useState } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { useAICreditsWallet, useAICreditsStats, useAICreditsTransactions, useAICreditsModelCosts,
  useAICreditsReconciliation, useAICreditsUsage, useProviderAudit, useExecutions } from '../../hooks/queries/useAIOperations';

const metric = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString() : 'Unavailable';

function State({ query, source = 'Odoo audit log' }: { query: any; source?: string }) {
  if (query.isLoading) return <p role="status">Loading…</p>;
  if (query.isError) return <p role="alert">Console API unavailable.</p>;
  const data = query.data;
  if (!data) return <p>Unavailable</p>;
  if (data.connected === false) return <p role="alert">Odoo execution telemetry unavailable.</p>;
  const local = !data.source;
  const loadedAt = local && query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toISOString() : 'Never';
  return <div>
    {data.error && <p role="alert">{data.error}: {data.message || data.error_warning}{data.required_scope && ` · requires ${data.required_scope}`}</p>}
    {data.error === 'MISSING_MANAGEMENT_KEY' && <p>Configure a management credential to read wallet and billed usage.</p>}
    <p className="text-xs text-secondary">Source: {data.source || source} · {local ? 'Last successful load' : 'Last successful sync'}: {data.cached_at || loadedAt}{data.is_stale ? ' · STALE cached data' : ''}</p>
  </div>;
}

function Records({ rows, columns }: { rows: any[]; columns: string[] }) {
  return <div style={{ overflowX: 'auto' }}><table className="nx-table"><thead><tr>{columns.map(c => <th key={c}>{c.replaceAll('_', ' ')}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={row.request_id || row.id || i}>{columns.map(c => <td key={c}>{row[c] == null ? 'Unavailable' : String(row[c])}</td>)}</tr>)}</tbody></table>
    {!rows.length && <p>No records available in this response.</p>}</div>;
}

export function AICreditsAccountPanel({ onConfigure }: { onConfigure: () => void }) {
  const [offset, setOffset] = useState(0);
  const [localOffset, setLocalOffset] = useState(0);
  const executions = useExecutions(20, localOffset);
  const [txOffset, setTxOffset] = useState(0);
  const wallet = useAICreditsWallet();
  const stats = useAICreditsStats();
  const models = useAICreditsModelCosts();
  const transactions = useAICreditsTransactions(20, txOffset);
  const usage = useAICreditsUsage(true, offset);
  const reconciliation = useAICreditsReconciliation();
  const audit = useProviderAudit(true);
  return <Card className="nx-ai-ops-panel" style={{ marginTop: 20 }}>
    <div className="nx-ai-ops-panel-header"><h3>AICredits account — read-only</h3><Button variant="secondary" onClick={onConfigure}>Credentials</Button></div>
    <p>Account-level billed data is separate from local execution estimates and is never added to them. Missing values remain unavailable.</p>
    <h4>Wallet</h4><State query={wallet} />
    <p>Balance: {metric(wallet.data?.balance)} {wallet.data?.currency || ''}{wallet.data?.low_balance_warning === true ? ' · Low balance reported by AICredits' : ''}</p>
    <Button variant="secondary" disabled={wallet.isFetching} onClick={() => wallet.refetch()}>Refresh wallet</Button>
    <h4>Billed usage — all-time account totals</h4><State query={stats} />
    <p>Tokens: {metric(stats.data?.total_tokens)} · Requests: {metric(stats.data?.total_requests)} · INR: {metric(stats.data?.total_cost_inr)} · USD: {metric(stats.data?.total_cost_usd)}</p>
    <p>Prompt: {metric(stats.data?.prompt_tokens)} · Completion: {metric(stats.data?.completion_tokens)}</p>
    <p>Provider-reported cost: {metric(stats.data?.reported_cost)} · Currency: {stats.data?.cost_currency || 'Unspecified by provider'}</p>
    <h4>Model costs — account reported period</h4><State query={models} />
    <p>Reported costs without a currency remain in the provider's unspecified unit.</p>
    <Records rows={models.data?.items || []} columns={['model', 'total_tokens', 'cost_inr', 'cost_usd', 'reported_cost', 'cost_currency']} />
    <h4>Wallet transactions</h4><State query={transactions} />
    <Records rows={transactions.data?.items || []} columns={['created_at', 'type', 'amount', 'currency', 'status']} />
    <Button variant="secondary" disabled={!txOffset} onClick={() => setTxOffset(v => Math.max(0, v - 20))}>Previous transactions</Button>
    <Button variant="secondary" disabled={!transactions.data?.has_more || transactions.isFetching} onClick={() => setTxOffset(v => v + 20)}>Next transactions</Button>
    <h4>Billed request usage</h4><State query={usage} />
    <Records rows={usage.data?.items || []} columns={['request_id', 'timestamp', 'model', 'prompt_tokens', 'completion_tokens', 'total_tokens', 'cost_inr', 'status']} />
    <Button variant="secondary" disabled={!offset} onClick={() => setOffset(v => Math.max(0, v - 20))}>Previous requests</Button>
    <Button variant="secondary" disabled={!usage.data?.has_more || usage.isFetching} onClick={() => setOffset(v => v + 20)}>Next requests</Button>
    <h4>Nexora executions — provider-reported usage and local estimates</h4><State query={executions} source="Odoo execution history" />
    <Records rows={executions.data?.data || []} columns={['executionId', 'provider', 'executionRole', 'requestedModel', 'resolvedModel', 'reportedModel', 'usageSource', 'promptTokens', 'completionTokens', 'tokenUsage', 'cost', 'costStatus', 'status']} />
    <Button variant="secondary" disabled={!localOffset} onClick={() => setLocalOffset(v => Math.max(0, v - 20))}>Previous executions</Button>
    <Button variant="secondary" disabled={!executions.data?.connected || localOffset + 20 >= (executions.data?.total || 0) || executions.isFetching} onClick={() => setLocalOffset(v => v + 20)}>Next executions</Button>
    <h4>Nexora reconciliation — bounded account sample</h4><State query={reconciliation} />
    <p>Status: {reconciliation.data?.status || 'Unavailable'} · {reconciliation.data?.message}</p>
    <p>Matched: {metric(reconciliation.data?.matched_count)} · Unmatched account requests: {metric(reconciliation.data?.unmatched_billed_count)} · Unmatched local executions: {metric(reconciliation.data?.unmatched_local_count)}</p>
    <p>Configured routing and provider-reported model strings are distinct evidence. Reported strings do not independently prove model identity.</p>
    <h4>Recent configuration changes</h4><State query={audit} />
    <Records rows={Array.isArray(audit.data) ? audit.data : []} columns={['create_date', 'user_id', 'provider_id', 'action', 'details']} />
  </Card>;
}
