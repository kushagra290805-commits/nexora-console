import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectRepository } from '../../repositories/projectRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';
import type { Project } from '../../types/project';

export const useProjects = (params?: { search?: string; status?: string }) => {
  return useQuery({
    queryKey: [QUERY_KEYS.PROJECTS, params],
    queryFn: () => projectRepository.getProjects(params),
  });
};

export const useProject = (id: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.PROJECTS, id],
    queryFn: () => projectRepository.getProjectById(id),
    enabled: !!id,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Project>) => projectRepository.createProject(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS] }),
  });
};

export const useUpdateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Project> }) =>
      projectRepository.updateProject(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS] }),
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectRepository.deleteProject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROJECTS] }),
  });
};
