import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clientEnvironmentRepository } from '../../repositories/clientEnvironmentRepository';

const KEYS = {
  envs: (projectId: string) => ['clientEnvironments', projectId] as const,
  caps: (projectId: string) => ['projectCapabilities', projectId] as const,
  env: (envId: string) => ['clientEnvironment', envId] as const,
};

export const useClientEnvironments = (projectId: string) => {
  return useQuery({
    queryKey: KEYS.envs(projectId),
    queryFn: () => clientEnvironmentRepository.listForProject(projectId),
    enabled: !!projectId,
  });
};

export const useProjectCapabilities = (projectId: string) => {
  return useQuery({
    queryKey: KEYS.caps(projectId),
    queryFn: () => clientEnvironmentRepository.getCapabilities(projectId),
    enabled: !!projectId,
  });
};

export const useClientEnvironment = (envId: string) => {
  return useQuery({
    queryKey: KEYS.env(envId),
    queryFn: () => clientEnvironmentRepository.getEnvironment(envId),
    enabled: !!envId,
  });
};

export const useProvisionEnvironment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (envId: string) => clientEnvironmentRepository.provision(envId),
    onSuccess: (_data, envId) => {
      qc.invalidateQueries({ queryKey: KEYS.env(envId) });
      qc.invalidateQueries({ queryKey: ['clientEnvironments'] });
    },
  });
};

export const useDeleteEnvironment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (envId: string) => clientEnvironmentRepository.deleteEnvironment(envId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clientEnvironments'] });
      qc.invalidateQueries({ queryKey: ['clientEnvironment'] });
    },
  });
};
