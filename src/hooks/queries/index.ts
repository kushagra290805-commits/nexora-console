import { useQuery } from '@tanstack/react-query';
import { runtimeService } from '../../services/runtimeService';
import { authService } from '../../services/authService';

export { useProjects } from './useProjects';
export { useTemplates } from './useTemplates';
export { useSessions } from './useSessions';
export { useDashboard } from './useDashboard';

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
