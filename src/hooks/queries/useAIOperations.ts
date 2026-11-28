import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';

const AI_KEYS = {
  RUNNING: 'ai:running',
  FAILED: 'ai:failed',
  QUEUE: 'ai:queue',
  TOKENS: 'ai:tokens',
  MODEL_STATS: 'ai:model_stats',
  PROVIDERS: 'ai:providers',
  ODOO_SETTINGS_URL: 'config:odoo_settings_url',
};

export const useRunningJobs = () =>
  useQuery({
    queryKey: [AI_KEYS.RUNNING],
    queryFn: () => apiClient.get('/ai/jobs/running').then(r => r.data),
  });

export const useFailedJobs = (limit = 20) =>
  useQuery({
    queryKey: [AI_KEYS.FAILED, limit],
    queryFn: () => apiClient.get('/ai/jobs/failed', { params: { limit } }).then(r => r.data),
    refetchInterval: 30000,
  });

export const useJobQueue = () =>
  useQuery({
    queryKey: [AI_KEYS.QUEUE],
    queryFn: () => apiClient.get('/ai/queue').then(r => r.data),
  });

export const useDashboardMetrics = (days = 7) =>
  useQuery({
    queryKey: ['ai:dashboard_metrics', days],
    queryFn: () => apiClient.get('/ai/metrics/dashboard', { params: { days } }).then(r => r.data),
    refetchInterval: 60000,
  });

export const useExecutions = (limit = 50, offset = 0) =>
  useQuery({
    queryKey: ['ai:executions', limit, offset],
    queryFn: () => apiClient.get('/ai/metrics/executions', { params: { limit, offset } }).then(r => r.data),
    refetchInterval: 60000,
  });

export const useProviders = () =>
  useQuery({
    queryKey: [AI_KEYS.PROVIDERS],
    queryFn: () => apiClient.get('/providers').then(r => r.data),
    staleTime: 60000,
  });

export const useGetProvider = (providerId: string) =>
  useQuery({
    queryKey: [AI_KEYS.PROVIDERS, providerId],
    queryFn: () => apiClient.get(`/providers/${providerId}`).then(r => r.data),
    enabled: !!providerId,
    staleTime: 30000,
  });

export const useOdooSettingsUrl = () =>
  useQuery({
    queryKey: [AI_KEYS.ODOO_SETTINGS_URL],
    queryFn: () => apiClient.get('/config/odoo-settings-url').then(r => r.data),
    staleTime: 3600000, // 1 hour
  });

export const useTestProvider = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (providerId: string) =>
      apiClient.post(`/providers/${providerId}/test`).then(r => r.data),
    onSuccess: () => client.invalidateQueries({ queryKey: [AI_KEYS.PROVIDERS] }),
  });
};

export const useRetryJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: number) => apiClient.post(`/ai/jobs/${jobId}/retry`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [AI_KEYS.RUNNING] });
      queryClient.invalidateQueries({ queryKey: [AI_KEYS.FAILED] });
      queryClient.invalidateQueries({ queryKey: [AI_KEYS.QUEUE] });
    },
  });
};

export const useStartJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: number) => apiClient.post(`/ai/jobs/${jobId}/start`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [AI_KEYS.RUNNING] });
      queryClient.invalidateQueries({ queryKey: [AI_KEYS.QUEUE] });
    },
  });
};

export const useAICreditsWallet = (forceRefresh = false) =>
  useQuery({
    queryKey: ['ai:aicredits:wallet', forceRefresh],
    queryFn: () => apiClient.get('/ai/aicredits/wallet', { params: { force_refresh: forceRefresh } }).then(r => r.data?.data || r.data),
    staleTime: 60000,
    refetchInterval: 120000,
  });

export const useAICreditsStats = (days = 7, forceRefresh = false) =>
  useQuery({
    queryKey: ['ai:aicredits:stats', days, forceRefresh],
    queryFn: () => apiClient.get('/ai/aicredits/stats', { params: { days, force_refresh: forceRefresh } }).then(r => r.data?.data || r.data),
    staleTime: 300000,
    refetchInterval: 300000,
  });

export const useAICreditsDaily = (days = 30, forceRefresh = false) =>
  useQuery({
    queryKey: ['ai:aicredits:daily', days, forceRefresh],
    queryFn: () => apiClient.get('/ai/aicredits/daily', { params: { days, force_refresh: forceRefresh } }).then(r => r.data?.data || r.data),
    staleTime: 300000,
  });

export const useAICreditsModelCosts = (days = 7, forceRefresh = false) =>
  useQuery({
    queryKey: ['ai:aicredits:models', days, forceRefresh],
    queryFn: () => apiClient.get('/ai/aicredits/models', { params: { days, force_refresh: forceRefresh } }).then(r => r.data?.data || r.data),
    staleTime: 300000,
  });

export const useAICreditsTransactions = (limit = 20, offset = 0, forceRefresh = false) =>
  useQuery({
    queryKey: ['ai:aicredits:transactions', limit, offset, forceRefresh],
    queryFn: () => apiClient.get('/ai/aicredits/transactions', { params: { limit, offset, force_refresh: forceRefresh } }).then(r => r.data?.data || r.data),
    staleTime: 120000,
  });

export const useAICreditsReconciliation = (days = 7) =>
  useQuery({
    queryKey: ['ai:aicredits:reconciliation', days],
    queryFn: () => apiClient.get('/ai/aicredits/reconciliation', { params: { days } }).then(r => r.data?.data || r.data),
    staleTime: 60000,
  });

export const useSaveProvider = () => {
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: ({ providerId, values }: { providerId: string; values: Record<string, string | boolean> }) =>
      apiClient.put(`/providers/${providerId}`, values).then(r => r.data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [AI_KEYS.PROVIDERS] });
      client.invalidateQueries({ queryKey: ['ai:aicredits:wallet'] });
      client.invalidateQueries({ queryKey: ['ai:aicredits:stats'] });
      client.invalidateQueries({ queryKey: ['ai:provider_audit'] });
    },
  });
};

export const useProviderAudit = (enabled: boolean) => useQuery({
  queryKey: ['ai:provider_audit'], enabled,
  queryFn: () => apiClient.get('/providers/audit/recent').then(r => r.data),
});

export const useAICreditsUsage = (enabled: boolean, offset = 0) => useQuery({
  queryKey: ['ai:aicredits:usage', offset], enabled,
  queryFn: () => apiClient.get('/ai/aicredits/usage', { params: { limit: 20, offset } }).then(r => r.data.data),
});
