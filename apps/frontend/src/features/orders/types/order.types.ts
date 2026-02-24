/**
 * Order Types
 *
 * GOOD: Types match backend response contract exactly
 * - Status enum matches backend OrderStatus
 * - All fields nullable/optional as per backend
 * - Dates are strings (ISO 8601) from backend serialization
 */

/**
 * Order Status Enum
 * Matches backend: apps/backend/src/features/orders/domain/order.model.ts
 */
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

/**
 * Order Item
 * Represents a single line item in an order
 */
export interface OrderItem {
  id: string;
  productName: string;
  productSku?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/**
 * Order
 * Complete order with items
 */
export interface Order {
  id: string;
  customerName: string;
  customerEmail?: string;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string; // ISO 8601 string
  updatedAt: string; // ISO 8601 string
}

/**
 * Create Order DTO
 * Input shape for creating a new order
 *
 * GOOD: Matches backend validation schema
 * - No totalAmount (server calculates)
 * - No lineTotal per item (server calculates)
 * - No status (server sets to 'pending')
 */
export interface CreateOrderDto {
  customerName: string;
  customerEmail?: string;
  items: {
    productName: string;
    productSku?: string;
    quantity: number;
    unitPrice: number;
  }[];
}

/**
 * Order List Response
 * Response shape for paginated order list
 * Matches backend: apps/backend/src/features/orders/orders.service.ts getOrders()
 */
export interface OrderListResponse {
  orders: Order[];
  nextCursor: string | null;
  hasMore: boolean;
}

/**
 * API Response Envelope
 * Generic wrapper for successful responses
 */
export interface ApiResponse<T> {
  data: T;
  requestId: string;
}

/**
 * API Error Envelope
 * Wrapper for error responses with retryability metadata
 */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: any;
    retryable: boolean; // CRITICAL: Helps client decide whether to retry
  };
  requestId: string;
}

// BAD: Don't create types that don't match backend
// interface Order {
//   id: number; // Backend uses string (UUID)
//   total: number; // Backend uses 'totalAmount'
// }

// BAD: Don't include fields that backend calculates
// interface CreateOrderDto {
//   totalAmount: number; // Server calculates this
//   status: string; // Server sets this
// }
