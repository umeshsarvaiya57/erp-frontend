import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerApi } from '../api/customerApi';
import { toast } from '../components/ui/toast/toastService';

export const useCustomers = (filters = {}, options = {}) => {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const customersQuery = useQuery({
    queryKey: ['customers', filters],
    queryFn: () => customerApi.getCustomers(filters),
    enabled,
  });

  const createMutation = useMutation({
    mutationFn: customerApi.createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Customer registered successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to register customer.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => customerApi.updateCustomer(id, data),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customer-ledger', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Customer updated successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update customer.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: customerApi.deleteCustomer,
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
      queryClient.invalidateQueries({ queryKey: ['customer-ledger', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Customer deleted successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete customer.');
    }
  });

  const recordPaymentMutation = useMutation({
    mutationFn: ({ id, data }) => customerApi.recordPayment(id, data),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customer-ledger', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['crm-timeline'] });
      toast.success('Customer payment recorded successfully.');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to record payment.');
    }
  });

  return {
    customers: customersQuery.data?.data || [],
    pagination: customersQuery.data?.pagination || null,
    isLoading: customersQuery.isLoading,
    isFetching: customersQuery.isFetching,
    isError: customersQuery.isError,
    refetch: customersQuery.refetch,

    createCustomer: createMutation.mutate,
    isCreating: createMutation.isPending,
    updateCustomer: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    deleteCustomer: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    recordPayment: recordPaymentMutation.mutate,
    isRecordingPayment: recordPaymentMutation.isPending,
  };
};

export const useCustomer = (id) => {
  const customerQuery = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerApi.getCustomerById(id),
    enabled: !!id,
    select: (res) => res.data,
  });

  return {
    customer: customerQuery.data,
    isLoading: customerQuery.isLoading,
    isError: customerQuery.isError,
  };
};

export const useCustomerLedger = (id) => {
  const ledgerQuery = useQuery({
    queryKey: ['customer-ledger', id],
    queryFn: () => customerApi.getCustomerLedger(id),
    enabled: !!id,
    select: (res) => res.data,
  });

  return {
    ledger: ledgerQuery.data,
    isLoading: ledgerQuery.isLoading,
    isError: ledgerQuery.isError,
    refetch: ledgerQuery.refetch,
  };
};

export default useCustomers;
