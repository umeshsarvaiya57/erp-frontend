import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../api/salesApi';
import { toast } from '../components/ui/toast/toastService';

export const useSales = (filters = {}, options = {}) => {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const salesQuery = useQuery({
    queryKey: ['sales', filters],
    queryFn: ({ signal }) => salesApi.getSales(filters, { signal }),
    enabled,
  });

  const invalidateSaleDeps = (saleId) => {
    queryClient.invalidateQueries({ queryKey: ['sales'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['customer'] });
    queryClient.invalidateQueries({ queryKey: ['inventory-history'] });
    queryClient.invalidateQueries({ queryKey: ['crm-timeline'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    queryClient.invalidateQueries({ queryKey: ['reports-financial'] });
    if (saleId) {
      queryClient.invalidateQueries({ queryKey: ['sale', saleId] });
      queryClient.invalidateQueries({ queryKey: ['public-sale', saleId] });
    }
  };

  const createSaleMutation = useMutation({
    mutationFn: salesApi.createSale,
    onSuccess: () => {
      invalidateSaleDeps();
      toast.success('Sale invoice created successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create sale invoice.');
    }
  });

  const cancelSaleMutation = useMutation({
    mutationFn: salesApi.cancelSale,
    onSuccess: (_res, saleId) => {
      invalidateSaleDeps(saleId);
      toast.success('Invoice cancelled and stock restored successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to cancel invoice.');
    }
  });

  return {
    sales: salesQuery.data?.data || [],
    pagination: salesQuery.data?.pagination || null,
    isLoading: salesQuery.isLoading,
    isError: salesQuery.isError,
    refetch: salesQuery.refetch,

    createSale: createSaleMutation.mutate,
    isCreating: createSaleMutation.isPending,
    cancelSale: cancelSaleMutation.mutate,
    isCancelling: cancelSaleMutation.isPending,
    cancellingId: cancelSaleMutation.isPending ? cancelSaleMutation.variables : null,
  };
};

export const useSale = (id) => {
  const saleQuery = useQuery({
    queryKey: ['sale', id],
    queryFn: () => salesApi.getSaleById(id),
    enabled: !!id,
    select: (res) => res.data,
  });

  return {
    sale: saleQuery.data,
    isLoading: saleQuery.isLoading,
    isError: saleQuery.isError,
  };
};

export const usePublicSale = (id) => {
  const publicSaleQuery = useQuery({
    queryKey: ['public-sale', id],
    queryFn: () => salesApi.getPublicSaleById(id),
    enabled: !!id,
    select: (res) => res.data,
  });

  return {
    sale: publicSaleQuery.data,
    isLoading: publicSaleQuery.isLoading,
    isError: publicSaleQuery.isError,
    error: publicSaleQuery.error,
  };
};

export default useSales;
