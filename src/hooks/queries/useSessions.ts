import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionRepository } from '../../repositories/sessionRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useSessions = (params?: { search?: string; status?: string }) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SESSIONS, params],
    queryFn: () => sessionRepository.getSessions(params),
    refetchInterval: 30000, // Live refresh every 30s
  });
};

export const useSession = (id: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.SESSIONS, id],
    queryFn: () => sessionRepository.getSession(id),
    enabled: !!id,
  });
};

export const useCreateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, name }: { projectId: string; name: string }) =>
      sessionRepository.createSession(projectId, name),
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

// Legacy compatibility
export const useUpdateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof sessionRepository.updateSession>[1] }) =>
      sessionRepository.updateSession(id, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] }),
  });
};
