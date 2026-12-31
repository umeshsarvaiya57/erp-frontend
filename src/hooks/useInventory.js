import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventoryApi';
import { toast } from '../components/ui/toast/toastService';

export const useInventory = (filters = {}, options = {}) => {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const historyQuery = useQuery({
    queryKey: ['inventory-history', filters],
    queryFn: () => inventoryApi.getInventoryHistory(filters),
    enabled,
  });

  const adjustStockMutation = useMutation({
    mutationFn: inventoryApi.adjustStock,
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-history'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      if (variables?.productId) {
        queryClient.invalidateQueries({ queryKey: ['product', variables.productId] });
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Stock level adjusted successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to adjust stock levels.');
    }
  });

  return {
    transactions: historyQuery.data?.data || [],
    pagination: historyQuery.data?.pagination || null,
    isLoading: historyQuery.isLoading,
    isError: historyQuery.isError,
    refetch: historyQuery.refetch,

    adjustStock: adjustStockMutation.mutate,
    isAdjusting: adjustStockMutation.isPending,
  };
};

export default useInventory;
