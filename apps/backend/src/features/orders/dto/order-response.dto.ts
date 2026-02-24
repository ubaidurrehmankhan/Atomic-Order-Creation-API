import { Order } from '../domain/order.model';
import { OrderItem } from '../domain/order-item.model';

/**
 * Order Item Response DTO
 *
 * GOOD: API response shape for order items
 * Exposes only necessary fields to client
 */
export interface OrderItemResponse {
  id: string;
  productName: string;
  productSku?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/**
 * Order Response DTO
 *
 * GOOD: API response shape for orders
 * - Transforms domain model to API contract
 * - Excludes internal fields (idempotencyKey not exposed)
 * - Consistent with API contract in claude.md
 */
export interface OrderResponse {
  id: string;
  customerName: string;
  customerEmail?: string;
  totalAmount: number;
  status: string;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Order Response DTO Transformer
 *
 * GOOD: Separates domain from API contract
 * - fromDomain: Converts domain model to API response
 * - Formats dates as ISO strings
 * - Maps nested items
 * - Type-safe transformation
 */
export const OrderResponseDto = {
  /**
   * Transform domain Order to API response
   */
  fromDomain(order: Order): OrderResponse {
    return {
      id: order.id,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      totalAmount: order.totalAmount,
      status: order.status,
      items: order.items.map(OrderItemResponseDto.fromDomain),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  },
};

/**
 * Order Item Response DTO Transformer
 */
export const OrderItemResponseDto = {
  /**
   * Transform domain OrderItem to API response
   */
  fromDomain(item: OrderItem): OrderItemResponse {
    return {
      id: item.id,
      productName: item.productName,
      productSku: item.productSku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    };
  },
};

// BAD PRACTICE Examples:

// DON'T: Return domain models directly
// return order; // Exposes internal fields, couples API to domain

// DON'T: Return entities directly
// return orderEntity; // Exposes TypeORM metadata, internal IDs

// DON'T: Mix response shapes
// Sometimes return { data: order }, sometimes return order directly

// GOOD PRACTICE:
// Always use consistent response envelope:
// return successResponse(OrderResponseDto.fromDomain(order), requestId);
