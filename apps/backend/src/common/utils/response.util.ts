import { AppError } from '../errors/app.error';

/**
 * Response envelope utilities
 *
 * GOOD: Consistent response format across all endpoints
 * - Success responses include data + requestId
 * - Error responses include error details + requestId + retryability
 *
 * All responses follow the same shape for predictable client handling
 */

/**
 * Success response envelope
 *
 * Usage:
 * ```typescript
 * @Post()
 * async create(@Req() req: Request, @Body() dto: CreateOrderDto) {
 *   const order = await this.service.createOrder(dto, idempotencyKey, req.id);
 *   return successResponse(OrderResponseDto.fromDomain(order), req.id);
 * }
 * ```
 *
 * Response:
 * ```json
 * {
 *   "data": { "id": "uuid", "customerName": "John", ... },
 *   "requestId": "uuid"
 * }
 * ```
 */
export function successResponse<T>(data: T, requestId: string) {
  return {
    data,
    requestId,
  };
}

/**
 * Error response envelope
 *
 * NOTE: This is typically not used directly in controllers
 * The HttpExceptionFilter automatically formats errors
 *
 * Response:
 * ```json
 * {
 *   "error": {
 *     "code": "ORDER_CREATION_FAILED",
 *     "message": "Human-readable message",
 *     "details": { "field": "value" },
 *     "retryable": false
 *   },
 *   "requestId": "uuid"
 * }
 * ```
 */
export function errorResponse(error: AppError, requestId: string) {
  return {
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
      retryable: error.retryable,
    },
    requestId,
  };
}

// BAD PRACTICE Examples:

// DON'T: Return inconsistent response shapes
// return { success: true, order }; // No requestId, different shape
// return { data: order }; // No requestId
// return order; // No envelope at all

// DON'T: Return raw errors
// catch (error) {
//   return { error: error.message }; // No code, no retryability
// }

// GOOD PRACTICE Examples:

// DO: Always use envelope for success
// return successResponse(data, requestId);

// DO: Always include requestId
// return successResponse(data, req.id);

// DO: Let HttpExceptionFilter handle errors
// throw new OrderCreationFailedError('Invalid total', { orderId });
