import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LoggerService } from '../../common/logging/logger.service';
import {
  DatabaseConnectionError,
  DatabaseTimeoutError,
} from '../../common/errors/app.error';
import {
  OrderCreationFailedError,
  OrderNotFoundError,
} from './errors/order.errors';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order } from './domain/order.model';
import { OrderItem } from './domain/order-item.model';
import { OrderEntity } from './entities/order.entity';
import { OrderItemEntity } from './entities/order-item.entity';

/**
 * Orders Service
 *
 * CRITICAL: Implements atomic order creation with SERIALIZABLE isolation
 *
 * Key patterns:
 * 1. Idempotency check INSIDE transaction (prevents race conditions)
 * 2. SERIALIZABLE isolation (strongest guarantee, prevents phantom reads)
 * 3. Rollback on ANY error (no partial state)
 * 4. Structured logging with requestId (correlation across logs)
 * 5. Map infrastructure errors to retryable, business errors to non-retryable
 */
@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(OrdersService.name);
  }

  /**
   * Create order atomically
   *
   * GOOD: Single transaction wraps ALL operations
   * - Idempotency check (inside transaction to prevent race)
   * - Order insertion
   * - Items bulk insertion
   * - Commit (all or nothing)
   *
   * BAD: Separate transactions
   * await orderRepo.save(order);
   * await itemRepo.save(items); // Failure here = orphan order
   *
   * @param dto - Validated order data
   * @param idempotencyKey - Unique key for idempotency
   * @param requestId - Request ID for correlation
   * @returns Created order with items
   * @throws OrderCreationFailedError - Business logic error (NOT retryable)
   * @throws DatabaseTimeoutError - Infrastructure error (retryable)
   * @throws DatabaseConnectionError - Infrastructure error (retryable)
   */
  async createOrder(
    dto: CreateOrderDto,
    idempotencyKey: string,
    requestId: string,
  ): Promise<Order> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    // CRITICAL: SERIALIZABLE isolation for order creation
    // Prevents phantom reads and ensures consistency
    await queryRunner.startTransaction('SERIALIZABLE');

    try {
      // 1. Idempotency check INSIDE transaction (prevents race)
      // GOOD: Check inside transaction ensures atomicity
      // BAD: Check outside transaction = potential duplicates under concurrency
      const existing = await queryRunner.manager.findOne(OrderEntity, {
        where: { idempotencyKey },
        relations: ['items'],
      });

      if (existing) {
        // GOOD: Return existing order, don't throw error
        // Client gets same response whether original or duplicate request
        await queryRunner.rollbackTransaction();
        this.logger.info(
          {
            requestId,
            orderId: existing.id,
            idempotencyKey,
          },
          'Duplicate idempotency key - returning existing order',
        );
        return this.mapToDomain(existing);
      }

      // 2. Create domain model (server-side calculations)
      // GOOD: Server calculates totals, client cannot manipulate
      const order = Order.create(dto, idempotencyKey);

      // 3. Insert order
      const orderEntity = this.mapToEntity(order);
      await queryRunner.manager.insert(OrderEntity, orderEntity);

      // 4. Bulk insert items
      // GOOD: Bulk insert is more efficient than individual inserts
      const itemEntities = order.items.map((item) =>
        this.mapItemToEntity(item, order.id),
      );
      await queryRunner.manager.insert(OrderItemEntity, itemEntities);

      // 5. Insert outbox event (if extension enabled)
      // await queryRunner.manager.insert(OutboxEntity, {
      //   aggregateId: order.id,
      //   aggregateType: 'Order',
      //   eventType: 'OrderCreated',
      //   payload: JSON.stringify(order),
      //   createdAt: new Date(),
      // });

      // 6. Commit (all or nothing)
      // GOOD: If commit fails, rollback happens automatically
      await queryRunner.commitTransaction();

      this.logger.info(
        {
          requestId,
          orderId: order.id,
          totalAmount: order.totalAmount,
          itemCount: order.items.length,
          idempotencyKey,
        },
        'Order created successfully',
      );

      return order;
    } catch (error) {
      // Rollback on ANY error
      // GOOD: Ensures no partial state (order without items, etc.)
      await queryRunner.rollbackTransaction();

      this.logger.error(
        {
          requestId,
          error: error.message,
          idempotencyKey,
        },
        'Order creation failed',
      );

      // Map to domain error with retryability
      // GOOD: Infrastructure errors are retryable, business errors are not
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        throw new DatabaseConnectionError();
      }

      if (error.message?.includes('timeout')) {
        throw new DatabaseTimeoutError();
      }

      // Business logic error (not retryable)
      throw new OrderCreationFailedError(error.message, { idempotencyKey });
    } finally {
      // CRITICAL: Always release query runner to prevent connection leaks
      await queryRunner.release();
    }
  }

  /**
   * Get order by ID
   *
   * GOOD: Eager load items in single query (no N+1)
   * BAD: Lazy loading items = multiple queries
   */
  async getOrder(id: string): Promise<Order | null> {
    const orderEntity = await this.dataSource.manager.findOne(OrderEntity, {
      where: { id },
      relations: ['items'],
    });

    if (!orderEntity) {
      return null;
    }

    return this.mapToDomain(orderEntity);
  }

  /**
   * Get orders with cursor-based pagination
   *
   * GOOD: Cursor-based pagination avoids skipping records under concurrent inserts
   * BAD: Offset-based pagination = inconsistent results under high write load
   *
   * @param cursor - Last order ID from previous page (optional)
   * @param limit - Page size (default 20, max 100)
   */
  async getOrders(
    cursor?: string,
    limit?: number,
  ): Promise<{ orders: Order[]; nextCursor: string | null; hasMore: boolean }> {
    // GOOD: Limit page size to prevent abuse
    const pageSize = Math.min(limit ?? 20, 100);

    const queryBuilder = this.dataSource.manager
      .createQueryBuilder(OrderEntity, 'order')
      .leftJoinAndSelect('order.items', 'items')
      .orderBy('order.createdAt', 'DESC')
      .addOrderBy('order.id', 'DESC')
      .take(pageSize + 1); // Fetch one extra to determine hasMore

    // GOOD: Cursor-based pagination
    if (cursor) {
      const cursorOrder = await this.dataSource.manager.findOne(OrderEntity, {
        where: { id: cursor },
      });

      if (cursorOrder) {
        queryBuilder.where(
          '(order.createdAt < :createdAt OR (order.createdAt = :createdAt AND order.id < :id))',
          {
            createdAt: cursorOrder.createdAt,
            id: cursorOrder.id,
          },
        );
      }
    }

    const orderEntities = await queryBuilder.getMany();

    // Determine if there are more results
    const hasMore = orderEntities.length > pageSize;
    const orders = orderEntities.slice(0, pageSize);

    // Next cursor is the last order ID in current page
    const nextCursor = hasMore ? orders[orders.length - 1].id : null;

    return {
      orders: orders.map((entity) => this.mapToDomain(entity)),
      nextCursor,
      hasMore,
    };
  }

  /**
   * Map entity to domain model
   *
   * GOOD: Separates persistence from domain
   * Converts database representation to domain model
   */
  private mapToDomain(entity: OrderEntity): Order {
    return new Order(
      entity.id,
      entity.customerName,
      entity.customerEmail ?? undefined,
      entity.totalAmount,
      entity.status,
      entity.items.map(
        (item) =>
          new OrderItem(
            item.id,
            item.productName,
            item.productSku ?? undefined,
            item.quantity,
            item.unitPrice,
            item.lineTotal,
          ),
      ),
      entity.idempotencyKey,
      entity.createdAt,
      entity.updatedAt,
    );
  }

  /**
   * Map domain model to entity
   *
   * GOOD: Separates domain from persistence
   * Converts domain model to database representation
   */
  private mapToEntity(order: Order): Partial<OrderEntity> {
    return {
      id: order.id,
      customerName: order.customerName,
      customerEmail: order.customerEmail ?? null,
      totalAmount: order.totalAmount,
      status: order.status,
      idempotencyKey: order.idempotencyKey,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  /**
   * Map domain item to entity
   */
  private mapItemToEntity(
    item: OrderItem,
    orderId: string,
  ): Partial<OrderItemEntity> {
    return {
      id: item.id,
      orderId,
      productName: item.productName,
      productSku: item.productSku ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      createdAt: new Date(),
    };
  }
}

// BAD PRACTICE Examples:

// DON'T: Use separate transactions
// async createOrderBad(dto: CreateOrderDto) {
//   const order = await this.orderRepo.save({ ...dto });
//   await this.itemRepo.save(dto.items); // Failure here = orphan order
// }

// DON'T: Trust client totals
// const order = { ...dto, totalAmount: dto.totalAmount }; // Client can manipulate

// DON'T: Check idempotency outside transaction
// const existing = await this.orderRepo.findOne({ where: { idempotencyKey } });
// if (existing) return existing;
// // Race condition: Another request could create order between check and insert
// await this.orderRepo.save(newOrder);

// DON'T: Use READ COMMITTED isolation
// await queryRunner.startTransaction('READ COMMITTED'); // Allows phantom reads

// DON'T: Forget to release query runner
// await queryRunner.connect();
// await queryRunner.startTransaction();
// // ... operations ...
// // Missing: await queryRunner.release(); = connection leak
