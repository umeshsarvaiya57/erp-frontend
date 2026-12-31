import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (failureCount >= 1) return false;
        const status = error?.status ?? 0;
        return status === 0 || status >= 500;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes cache stale duration
    },
  },
});

export default queryClient;
