import { Controller, Get, Param, Post, Query, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { successResponse } from '../../common/utils/response.util';
import {
  MissingIdempotencyKeyError,
  OrderNotFoundError,
  OrderValidationError,
} from './errors/order.errors';
import { OrdersService } from './orders.service';
import { CreateOrderDto, OrderResponseDto } from './dto';

/**
 * Orders Controller
 *
 * GOOD: Thin HTTP layer
 * - Validates input at boundary
 * - Extracts headers/query params
 * - Delegates business logic to service
 * - Wraps responses with requestId
 */
@Controller('v1/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Create order
   */
  @Post()
  async create(@Req() req: Request, @Res() res: Response) {
    const requestId = (req as any).id;
    const idempotencyKey = req.header('idempotency-key');

    if (!idempotencyKey) {
      throw new MissingIdempotencyKeyError();
    }

    let dto: CreateOrderDto;
    try {
      // GOOD: Validate at controller edge
      dto = CreateOrderDto.parse(req.body);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new OrderValidationError('Invalid order payload', {
          issues: error.errors,
        });
      }
      throw error;
    }

    const order = await this.ordersService.createOrder(
      dto,
      idempotencyKey,
      requestId,
    );

    return res
      .status(201)
      .json(successResponse(OrderResponseDto.fromDomain(order), requestId));
  }

  /**
   * Get order by ID
   */
  @Get(':id')
  async getById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req as any).id;
    const order = await this.ordersService.getOrder(id);

    if (!order) {
      throw new OrderNotFoundError(id);
    }

    return successResponse(OrderResponseDto.fromDomain(order), requestId);
  }

  /**
   * List orders with cursor pagination
   */
  @Get()
  async list(
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Req() req: Request,
  ) {
    const requestId = (req as any).id;
    const parsedLimit = limit !== undefined ? Number(limit) : undefined;

    if (
      parsedLimit !== undefined &&
      (!Number.isFinite(parsedLimit) || parsedLimit <= 0)
    ) {
      throw new OrderValidationError('Limit must be a positive number', {
        limit,
      });
    }

    const result = await this.ordersService.getOrders(cursor, parsedLimit);

    return successResponse(
      {
        orders: result.orders.map(OrderResponseDto.fromDomain),
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
      },
      requestId,
    );
  }
}
