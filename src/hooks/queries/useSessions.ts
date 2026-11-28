import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionRepository, builderConfigurationRepository } from '../../repositories/sessionRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';
import type { CreateSessionPayload } from '../../types/session';

export const useSessions = (params?: { search?: string; status?: string }) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SESSIONS, params],
    queryFn: () => sessionRepository.getSessions(params),
    refetchInterval: 30000, // Live refresh every 30s
  });
};

export const useSession = (id: string) => {
  const query = useQuery({
    queryKey: [QUERY_KEYS.SESSIONS, id],
    queryFn: ({ signal }) => sessionRepository.getSession(id, signal),
    enabled: !!id,
    refetchInterval: 5000,
  });
  // Cached data can describe a prior canonical version while refresh runs.
  const current = query.data?.id === id ? query.data : undefined;
  return { ...query, data: current && (query.isFetching || query.isError) ? { ...current, review: null } : current };
};

export const useBuilderConfigurations = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.BUILDER_CONFIGURATIONS],
    queryFn: () => builderConfigurationRepository.getAll(),
    staleTime: 5 * 60 * 1000, // Configs rarely change — cache 5 minutes
  });
};

export const useCreateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSessionPayload) =>
      sessionRepository.createSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    },
  });
};

export const useResumeSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionRepository.resumeSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] }),
  });
};

export const usePauseSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionRepository.pauseSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] }),
  });
};

export const useTerminateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionRepository.terminateSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] }),
  });
};

export const useDeleteSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionRepository.deleteSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] }),
  });
};
