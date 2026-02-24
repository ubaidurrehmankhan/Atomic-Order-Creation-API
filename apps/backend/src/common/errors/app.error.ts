/**
 * Base application error class
 *
 * GOOD: Structured error with metadata for client responses
 * - code: Machine-readable error identifier (e.g., ORDER_CREATION_FAILED)
 * - message: Human-readable error description
 * - statusCode: HTTP status code for response
 * - retryable: Indicates if client should retry the request
 * - details: Additional context for debugging
 *
 * Error Contract Pattern:
 * - Infrastructure errors (DB timeout, connection refused) → retryable: true
 * - Business logic errors (validation, duplicate key) → retryable: false
 */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly statusCode: number,
    public readonly retryable: boolean = false,
    public readonly details?: any,
  ) {
    super(message);
    this.name = this.constructor.name;

    // GOOD: Maintains proper stack trace in V8 engines
    Error.captureStackTrace(this, this.constructor);
  }
}

// GOOD: Domain-specific errors with clear semantics
// These are NOT retryable because they indicate business rule violations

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

export class OrderCreationFailedError extends AppError {
  constructor(reason: string, details?: any) {
    super(
      'ORDER_CREATION_FAILED',
      reason,
      500,
      false, // NOT retryable - indicates data/business rule violation
      details,
    );
  }
}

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

// Infrastructure errors (RETRYABLE — transient failures)

export class DatabaseTimeoutError extends AppError {
  constructor() {
    super(
      'DATABASE_TIMEOUT',
      'Database operation timed out',
      503,
      true, // Retryable - transient infrastructure issue
    );
  }
}

export class DatabaseConnectionError extends AppError {
  constructor() {
    super(
      'DATABASE_CONNECTION_ERROR',
      'Could not connect to database',
      503,
      true, // Retryable - transient infrastructure issue
    );
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(service: string) {
    super(
      'SERVICE_UNAVAILABLE',
      `Service ${service} is temporarily unavailable`,
      503,
      true, // Retryable
      { service },
    );
  }
}

// BAD PRACTICE: Don't use generic errors without context
// throw new Error('Something went wrong'); // No code, no retryability, no details
