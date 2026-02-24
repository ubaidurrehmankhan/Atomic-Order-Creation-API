import { v4 as uuidv4 } from 'uuid';
import { CreateOrderDto } from '../dto/create-order.dto';
import { OrderItem } from './order-item.model';

/**
 * Order Domain Model
 *
 * GOOD: Business logic lives here, not in controllers
 * - Server calculates totals
 * - Immutable after creation
 * - Framework-agnostic
 */
export class Order {
  readonly id: string;
  readonly customerName: string;
  readonly customerEmail?: string;
  readonly totalAmount: number;
  readonly status: string;
  readonly items: OrderItem[];
  readonly idempotencyKey: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(
    id: string,
    customerName: string,
    customerEmail: string | undefined,
    totalAmount: number,
    status: string,
    items: OrderItem[],
    idempotencyKey: string,
    createdAt: Date,
    updatedAt: Date,
  ) {
    this.id = id;
    this.customerName = customerName;
    this.customerEmail = customerEmail;
    this.totalAmount = totalAmount;
    this.status = status;
    this.items = items;
    this.idempotencyKey = idempotencyKey;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  /**
   * Create a new Order from validated input
   *
   * GOOD: Server-side calculation of totals
   * BAD: Trusting client-provided totals
   */
  static create(dto: CreateOrderDto, idempotencyKey: string): Order {
    const items = dto.items.map((item) => OrderItem.create(item));
    const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const now = new Date();
    const normalizedEmail =
      dto.customerEmail && dto.customerEmail.trim() !== ''
        ? dto.customerEmail
        : undefined;

    return new Order(
      uuidv4(),
      dto.customerName,
      normalizedEmail,
      totalAmount,
      'pending',
      items,
      idempotencyKey,
      now,
      now,
    );
  }
}
