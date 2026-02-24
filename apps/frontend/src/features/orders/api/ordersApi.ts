import apiClient from '@/lib/api-client';
import type {
  Order,
  OrderItem,
  CreateOrderDto,
  OrderListResponse,
  ApiResponse,
} from '../types/order.types';

type RawNumeric = number | string;

interface RawOrderItem extends Omit<OrderItem, 'unitPrice' | 'lineTotal'> {
  unitPrice: RawNumeric;
  lineTotal: RawNumeric;
}

interface RawOrder extends Omit<Order, 'totalAmount' | 'items'> {
  totalAmount: RawNumeric;
  items: RawOrderItem[];
}

function toNumber(value: RawNumeric): number {
  return typeof value === 'number' ? value : Number(value);
}

function normalizeOrder(order: RawOrder): Order {
  return {
    ...order,
    totalAmount: toNumber(order.totalAmount),
    items: order.items.map((item) => ({
      ...item,
      unitPrice: toNumber(item.unitPrice),
      lineTotal: toNumber(item.lineTotal),
    })),
  };
}

/**
 * Orders API Module
 *
 * GOOD: All API functions in one place
 * - Uses typed apiClient
 * - Extracts data from response envelope
 * - Generates idempotency keys
 * - Returns typed data
 */

/**
 * Create a new order
 *
 * GOOD: Idempotency-Key header generated per request
 * - POST /v1/orders with CreateOrderDto
 * - Returns Order with server-calculated totals
 * - Idempotency key prevents duplicate orders on retry
 *
 * @param dto - Order data (customer info + items)
 * @returns Created order with ID, totals, and timestamps
 * @throws Error with retryable metadata on failure
 */
export async function createOrder(dto: CreateOrderDto): Promise<Order> {
  // GOOD: Generate unique idempotency key per request
  // This prevents duplicate orders if client retries due to network failure
  const idempotencyKey = crypto.randomUUID();

  const response = await apiClient.post<ApiResponse<RawOrder>>(
    '/v1/orders',
    dto,
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  );

  // GOOD: Extract data from response envelope
  // Backend returns: { data: Order, requestId: string }
  return normalizeOrder(response.data.data);
}

/**
 * Get order by ID
 *
 * GOOD: Simple GET request with ID param
 * - GET /v1/orders/:id
 * - Returns Order with items
 * - Returns null if not found (404)
 *
 * @param id - Order UUID
 * @returns Order or null if not found
 */
export async function getOrder(id: string): Promise<Order | null> {
  try {
    const response = await apiClient.get<ApiResponse<RawOrder>>(
      `/v1/orders/${id}`
    );
    return normalizeOrder(response.data.data);
  } catch (error: any) {
    // GOOD: Handle 404 gracefully by returning null
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Get paginated list of orders
 *
 * GOOD: Cursor-based pagination
 * - GET /v1/orders?cursor=uuid&limit=20
 * - Returns orders, nextCursor, hasMore
 * - Cursor-based pagination is stable under concurrent inserts
 *
 * @param cursor - Last order ID from previous page (optional)
 * @param limit - Page size (default 20, max 100)
 * @returns OrderListResponse with orders and pagination metadata
 */
export async function getOrders(
  cursor?: string,
  limit: number = 20
): Promise<OrderListResponse> {
  const params = new URLSearchParams();
  if (cursor) {
    params.append('cursor', cursor);
  }
  params.append('limit', limit.toString());

  const url = `/v1/orders?${params.toString()}`;
  const response = await apiClient.get<
    ApiResponse<Omit<OrderListResponse, 'orders'> & { orders: RawOrder[] }>
  >(url);

  // GOOD: Extract data from response envelope
  return {
    ...response.data.data,
    orders: response.data.data.orders.map(normalizeOrder),
  };
}

// BAD: No idempotency key
// export async function createOrder(dto: CreateOrderDto) {
//   return apiClient.post('/v1/orders', dto); // Duplicate orders on retry
// }

// BAD: Don't extract data from envelope
// export async function getOrder(id: string) {
//   const response = await apiClient.get(`/v1/orders/${id}`);
//   return response; // Returns full Axios response, not just order data
// }

// BAD: Offset-based pagination
// export async function getOrders(page: number) {
//   return apiClient.get(`/v1/orders?page=${page}`); // Skips records under concurrent inserts
// }
