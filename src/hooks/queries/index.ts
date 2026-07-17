import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectService } from '../../services/projectService';
import { sessionService } from '../../services/sessionService';
import { templateService } from '../../services/templateService';
import { runtimeService } from '../../services/runtimeService';
import { authService } from '../../services/authService';

export const useProjects = () => {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.list()
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => projectService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    }
  });
};

export const useTemplates = () => {
  return useQuery({
    queryKey: ['templates'],
    queryFn: () => templateService.list()
  });
};

export const useSessions = () => {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionService.getSessions()
  });
};

export const useRuntime = () => {
  return useQuery({
    queryKey: ['runtime'],
    queryFn: () => runtimeService.status()
  });
};

export const useCurrentUser = () => {
  return useQuery({
    queryKey: ['user'],
    queryFn: () => authService.checkSession()
  });
};
