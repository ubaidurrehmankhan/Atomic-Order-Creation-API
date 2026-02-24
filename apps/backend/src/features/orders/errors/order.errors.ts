import { AppError } from '../../../common/errors/app.error';

/**
 * Order-specific errors
 *
 * GOOD: Domain-specific errors extending AppError
 * - Clear error codes for client handling
 * - Appropriate HTTP status codes
 * - Retryability based on error type
 * - Contextual details for debugging
 */

/**
 * Order Creation Failed Error
 *
 * GOOD: NOT retryable - indicates business rule violation or data error
 * Use when:
 * - Transaction fails due to constraint violation
 * - Business logic prevents order creation
 * - Data integrity issues
 *
 * Status: 500 (Internal Server Error)
 */
export class OrderCreationFailedError extends AppError {
  constructor(reason: string, details?: any) {
    super(
      'ORDER_CREATION_FAILED',
      reason,
      500,
      false, // NOT retryable - data/business rule violation
      details,
    );
  }
}

/**
 * Order Not Found Error
 *
 * GOOD: NOT retryable - resource doesn't exist
 * Use when:
 * - GET /v1/orders/:id with non-existent ID
 * - Referencing deleted order
 *
 * Status: 404 (Not Found)
 */
export class OrderNotFoundError extends AppError {
  constructor(orderId: string) {
    super(
      'ORDER_NOT_FOUND',
      `Order with ID ${orderId} not found`,
      404,
      false, // NOT retryable - resource doesn't exist
      { orderId },
    );
  }
}

/**
 * Order Validation Error
 *
 * GOOD: NOT retryable - invalid input from client
 * Use when:
 * - Zod validation fails
 * - Business validation fails (e.g., invalid quantity)
 * - Missing required fields
 *
 * Status: 400 (Bad Request)
 */
export class OrderValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(
      'ORDER_VALIDATION_ERROR',
      message,
      400,
      false, // NOT retryable - invalid input
      details,
    );
  }
}

/**
 * Duplicate Idempotency Key Error
 *
 * GOOD: NOT retryable - duplicate request
 * Use when:
 * - Client resubmits request with same idempotency key
 * - Idempotency check finds existing order
 *
 * Status: 409 (Conflict)
 *
 * NOTE: In practice, we return the existing order instead of throwing this error
 * This error class is here for completeness if needed in future
 */
export class DuplicateIdempotencyKeyError extends AppError {
  constructor(idempotencyKey: string) {
    super(
      'DUPLICATE_IDEMPOTENCY_KEY',
      'Request with this idempotency key has already been processed',
      409,
      false, // NOT retryable - duplicate request
      { idempotencyKey },
    );
  }
}

/**
 * Missing Idempotency Key Error
 *
 * GOOD: NOT retryable - missing required header
 * Use when:
 * - POST /v1/orders without Idempotency-Key header
 *
 * Status: 400 (Bad Request)
 */
export class MissingIdempotencyKeyError extends AppError {
  constructor() {
    super(
      'MISSING_IDEMPOTENCY_KEY',
      'Idempotency-Key header is required',
      400,
      false, // NOT retryable - missing required header
    );
  }
}

// BAD PRACTICE Examples:

// DON'T: Use generic errors without context
// throw new Error('Order creation failed'); // No code, no status, no details

// DON'T: Use wrong status codes
// throw new AppError('ORDER_NOT_FOUND', 'Not found', 500); // Should be 404

// DON'T: Mark retryable incorrectly
// throw new AppError('ORDER_VALIDATION_ERROR', 'Invalid', 400, true); // Validation errors should NOT be retryable

// GOOD PRACTICE Examples:

// DO: Use specific error classes
// throw new OrderNotFoundError(orderId);

// DO: Include context in details
// throw new OrderCreationFailedError('Transaction failed', { idempotencyKey });

// DO: Let HttpExceptionFilter handle error formatting
// Just throw the error, filter will convert to proper response envelope
