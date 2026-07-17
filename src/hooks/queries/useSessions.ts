import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionRepository } from '../../repositories/sessionRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useSessions = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.SESSIONS],
    queryFn: () => sessionRepository.getSessions()
  });
};

export const useCreateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, name }: { projectId: string; name: string }) => 
      sessionRepository.createSession(projectId, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    }
  });
};

export const useUpdateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof sessionRepository.updateSession>[1] }) => 
      sessionRepository.updateSession(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    }
  });
};

export const useDeleteSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionRepository.deleteSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
    }
  });
};
