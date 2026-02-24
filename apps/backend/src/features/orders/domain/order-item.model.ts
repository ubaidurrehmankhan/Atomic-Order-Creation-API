import { v4 as uuidv4 } from 'uuid';
import { OrderItemDto } from '../dto/create-order.dto';

/**
 * Order Item Domain Model
 *
 * GOOD: Encapsulates server-side calculations
 * - Immutable after creation
 * - lineTotal is always derived, never client-supplied
 */
export class OrderItem {
  readonly id: string;
  readonly productName: string;
  readonly productSku?: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly lineTotal: number;

  constructor(
    id: string,
    productName: string,
    productSku: string | undefined,
    quantity: number,
    unitPrice: number,
    lineTotal: number,
  ) {
    this.id = id;
    this.productName = productName;
    this.productSku = productSku;
    this.quantity = quantity;
    this.unitPrice = unitPrice;
    this.lineTotal = lineTotal;
  }

  /**
   * Create OrderItem from validated DTO
   */
  static create(dto: OrderItemDto): OrderItem {
    const lineTotal = dto.quantity * dto.unitPrice;
    return new OrderItem(
      uuidv4(),
      dto.productName,
      dto.productSku,
      dto.quantity,
      dto.unitPrice,
      lineTotal,
    );
  }
}
