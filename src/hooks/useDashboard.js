import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/dashboardApi';

export const useDashboard = () => {
  const dashboardQuery = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
    select: (res) => res.data,
    refetchInterval: 60000, // Refresh every 60s only while tab is active
    refetchIntervalInBackground: false,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  return {
    stats: dashboardQuery.data,
    isLoading: dashboardQuery.isLoading,
    isFetching: dashboardQuery.isFetching,
    isError: dashboardQuery.isError,
    error: dashboardQuery.error,
    refetch: dashboardQuery.refetch,
    dataUpdatedAt: dashboardQuery.dataUpdatedAt,
  };
};

export default useDashboard;
