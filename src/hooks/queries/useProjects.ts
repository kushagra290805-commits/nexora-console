import { useQuery } from '@tanstack/react-query';
import { projectRepository } from '../../repositories/projectRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useProjects = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.PROJECTS],
    queryFn: () => projectRepository.getProjects(),
  });
};

export const useProject = (id: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.PROJECTS, id],
    queryFn: () => projectRepository.getProjectById(id),
    enabled: !!id,
  });
};
