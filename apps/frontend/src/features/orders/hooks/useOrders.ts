import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { createOrder, getOrder, getOrders } from '../api/ordersApi';
import type { CreateOrderDto, OrderListResponse } from '../types/order.types';

// GOOD: Mutation hook with cache invalidation
export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateOrderDto) => createOrder(dto),
    onSuccess: (data) => {
      // Invalidate orders list to refetch
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      
      // Optionally set the created order in cache
      queryClient.setQueryData(['order', data.id], data);
    },
    onError: (error: Error) => {
      console.error('Order creation failed:', error);
    },
  });
}

// GOOD: Query hook for single order with null handling
export function useOrder(id: string | null) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrder(id!),
    enabled: !!id, // Only run query if id exists
    staleTime: 30000, // Cache for 30 seconds
  });
}

// GOOD: Query hook for orders list with cursor pagination
export function useOrders(
  cursor?: string,
  limit: number = 20,
): UseQueryResult<OrderListResponse, Error> {
  return useQuery<OrderListResponse, Error>({
    queryKey: ['orders', cursor, limit],
    queryFn: () => getOrders(cursor, limit),
    staleTime: 30000, // Cache for 30 seconds
    // React Query v5 replaces keepPreviousData with placeholderData helper.
    placeholderData: keepPreviousData,
  });
}
