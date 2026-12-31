import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { purchaseApi } from '../api/purchaseApi';
import { toast } from '../components/ui/toast/toastService';

export const usePurchases = (filters = {}, options = {}) => {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const purchasesQuery = useQuery({
    queryKey: ['purchases', filters],
    queryFn: () => purchaseApi.getPurchases(filters),
    enabled,
  });

  const invalidatePurchaseDeps = (purchaseId) => {
    queryClient.invalidateQueries({ queryKey: ['purchases'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
    queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    queryClient.invalidateQueries({ queryKey: ['supplier'] });
    queryClient.invalidateQueries({ queryKey: ['inventory-history'] });
    queryClient.invalidateQueries({ queryKey: ['crm-timeline'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    queryClient.invalidateQueries({ queryKey: ['reports-financial'] });
    if (purchaseId) {
      queryClient.invalidateQueries({ queryKey: ['purchase', purchaseId] });
    }
  };

  const createPurchaseMutation = useMutation({
    mutationFn: purchaseApi.createPurchase,
    onSuccess: () => {
      invalidatePurchaseDeps();
      toast.success('Purchase order created successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create purchase order.');
    }
  });

  const cancelPurchaseMutation = useMutation({
    mutationFn: purchaseApi.cancelPurchase,
    onSuccess: (_res, purchaseId) => {
      invalidatePurchaseDeps(purchaseId);
      toast.success('Purchase order cancelled and stock reversed.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to cancel purchase order.');
    }
  });

  return {
    purchases: purchasesQuery.data?.data || [],
    pagination: purchasesQuery.data?.pagination || null,
    isLoading: purchasesQuery.isLoading,
    isError: purchasesQuery.isError,
    refetch: purchasesQuery.refetch,

    createPurchase: createPurchaseMutation.mutate,
    isCreating: createPurchaseMutation.isPending,
    cancelPurchase: cancelPurchaseMutation.mutate,
    isCancelling: cancelPurchaseMutation.isPending,
    cancellingId: cancelPurchaseMutation.isPending ? cancelPurchaseMutation.variables : null,
  };
};

export const usePurchase = (id) => {
  const purchaseQuery = useQuery({
    queryKey: ['purchase', id],
    queryFn: () => purchaseApi.getPurchaseById(id),
    enabled: !!id,
    select: (res) => res.data,
  });

  return {
    purchase: purchaseQuery.data,
    isLoading: purchaseQuery.isLoading,
    isError: purchaseQuery.isError,
  };
};

export default usePurchases;
