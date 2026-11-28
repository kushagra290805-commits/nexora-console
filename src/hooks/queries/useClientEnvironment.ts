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

export const useLeadEnvironmentBinding = (projectId: string, enabled: boolean) => useQuery({
  queryKey: ['leadEnvironmentBinding', projectId],
  queryFn: () => clientEnvironmentRepository.getLeadBinding(projectId),
  enabled: !!projectId && enabled,
});

export const useConfigureLeadEnvironment = (projectId: string) => {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['leadEnvironmentBinding', projectId] });
    qc.invalidateQueries({ queryKey: ['clientEnvironments', projectId] });
  };
  return {
    bind: useMutation({ mutationFn: (environmentId: number) => clientEnvironmentRepository.bindLeadEnvironment(projectId, environmentId), onSuccess: refresh }),
    issue: useMutation({ mutationFn: (envId: string) => clientEnvironmentRepository.issueLeadCredential(projectId, envId), onSuccess: refresh }),
    rotate: useMutation({ mutationFn: (envId: string) => clientEnvironmentRepository.rotateLeadCredential(projectId, envId), onSuccess: refresh }),
  };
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

export const useCreateEnvironment = (projectId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string }) => clientEnvironmentRepository.createEnvironment(projectId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.envs(projectId) });
    },
  });
};

export const useProvisionModules = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ envId, payload }: { envId: string, payload: { capabilities: string[]; business_category?: string } }) => clientEnvironmentRepository.provisionModules(envId, payload),
    onSuccess: (_data, { envId }) => {
      qc.invalidateQueries({ queryKey: KEYS.env(envId) });
      qc.invalidateQueries({ queryKey: ['clientEnvironments'] });
    },
  });
};
