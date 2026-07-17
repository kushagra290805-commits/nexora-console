import { useQuery } from '@tanstack/react-query';
import { dashboardRepository } from '../../repositories/dashboardRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';

export const useDashboard = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD],
    queryFn: () => dashboardRepository.getDashboardData(),
  });
};
