import { useQuery } from '@tanstack/react-query';
import { reportApi } from '../api/reportApi';

export const useReports = (filters = {}) => {
  const financialQuery = useQuery({
    queryKey: ['reports-financial', filters],
    queryFn: () => reportApi.getFinancialReport(filters),
    select: (res) => res.data,
  });

  return {
    financialReport: financialQuery.data,
    isLoading: financialQuery.isLoading,
    isError: financialQuery.isError,
    refetch: financialQuery.refetch,
  };
};

export default useReports;
