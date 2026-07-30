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
    refetchInterval: 15000,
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
    refetchInterval: 15000,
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

export const useTestProvider = () =>
  useMutation({
    mutationFn: (providerId: string) =>
      apiClient.post(`/providers/${providerId}/test`).then(r => r.data),
  });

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
