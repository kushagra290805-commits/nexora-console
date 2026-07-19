import { useQuery } from '@tanstack/react-query';
import { templateRepository } from '../../repositories/templateRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useTemplates = (params?: { search?: string }) => {
  return useQuery({
    queryKey: [QUERY_KEYS.TEMPLATES, params],
    queryFn: () => templateRepository.getTemplates(params),
  });
};
