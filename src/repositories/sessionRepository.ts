import { apiClient } from '../api/client';
import type {
  Session,
  SessionListResponse,
  CreateSessionPayload,
  BuilderConfigurationListResponse,
} from '../types/session';

export type TerminationResult = {
  status: 'success' | 'partial' | 'unverified';
  cleanup: 'completed' | 'not_required' | 'failed' | 'unverified';
};

export type StopResult = { status: 'failed' | 'unverified' };

export const sessionRepository = {
  getSessions: async (params?: { search?: string; status?: string }, signal?: AbortSignal): Promise<SessionListResponse> => {
    const res = await apiClient.get('/sessions', {
      params,
      ...(signal ? { signal, headers: { 'X-Suppress-Toast': 'true' } } : {}),
    });
    return res.data;
  },

  getSession: async (id: string, signal?: AbortSignal): Promise<Session | null> => {
    try {
      const res = await apiClient.get(`/sessions/${id}`, { signal });
      return res.data;
    } catch (err: any) {
      if (err.response?.status === 404) return null;
      throw err;
    }
  },

  createSession: async (payload: CreateSessionPayload): Promise<Session> => {
    const res = await apiClient.post('/sessions', payload, {
      headers: { 'X-Suppress-Toast': 'true' },
    });
    return res.data;
  },

  resumeSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/resume`);
  },

  pauseSession: async (id: string): Promise<StopResult> => {
    const res = await apiClient.post(`/sessions/${id}/pause`);
    const result = res?.data;
    if (result && Number.isSafeInteger(result.session_id) && String(result.session_id) === id
        && result.action === 'pause' && result.runtime_state === 'unverified'
        && result.status === 'failed' && result.reason === 'stop_path_error') {
      return { status: 'failed' };
    }
    return { status: 'unverified' };
  },

  terminateSession: async (id: string): Promise<TerminationResult> => {
    const res = await apiClient.post(`/sessions/${id}/terminate`);
    const result = res?.data;
    const reasons: Record<string, string> = {
      completed: 'cleanup_completed', not_required: 'no_workspace', failed: 'cleanup_failed',
    };
    if (result && result.action === 'terminate' && Number.isSafeInteger(result.session_id)
        && String(result.session_id) === id && result.cancelled === true
        && typeof result.cleanup === 'string' && Object.prototype.hasOwnProperty.call(reasons, result.cleanup)
        && result.reason === reasons[result.cleanup]
        && result.status === (result.cleanup === 'failed' ? 'partial' : 'success')) {
      return { status: result.status, cleanup: result.cleanup };
    }
    return { status: 'unverified', cleanup: 'unverified' };
  },

  restartSession: async (id: string): Promise<void> => {
    await apiClient.post(`/sessions/${id}/restart`);
  },

  deleteSession: async (id: string): Promise<void> => {
    await apiClient.delete(`/sessions/${id}`);
  },
};

export const builderConfigurationRepository = {
  getAll: async (): Promise<BuilderConfigurationListResponse> => {
    const res = await apiClient.get('/builder-configurations');
    const data = res.data?.data;
    // Validate the read shape, not semantic-version policy. Missing validation
    // from an older backend remains unknown to the existing selection helper.
    if (!Array.isArray(data) || data.some(config => !config ||
        typeof config.id !== 'string' || !/^[1-9]\d*$/.test(config.id) ||
        ['name', 'semanticVersion', 'environment', 'status'].some(key => typeof config[key] !== 'string') ||
        (config.metadataValidation?.status === 'valid' && ['name', 'semanticVersion', 'environment'].some(key => !config[key])) ||
        (config.metadataValidation !== undefined && (!config.metadataValidation ||
          !['valid', 'invalid', 'unknown'].includes(config.metadataValidation.status) ||
          (config.metadataValidation.reason !== undefined && typeof config.metadataValidation.reason !== 'string')))) ||
        new Set(data.map(config => config.id)).size !== data.length) {
      throw new Error('Configuration information could not be loaded completely. Refresh configurations.');
    }
    return res.data;
  },
};
