import { Injectable, Scope } from '@nestjs/common';
import { PinoLogger } from 'pino-nestjs';

/**
 * Logger Service
 *
 * GOOD: Wrapper around PinoLogger for structured JSON logging
 * - Automatic request context tracking (req.id)
 * - Consistent log format across application
 * - Performance optimized (Pino is 5x faster than Winston)
 *
 * Usage:
 * ```typescript
 * constructor(private readonly logger: LoggerService) {}
 *
 * this.logger.info({ orderId, totalAmount }, 'Order created successfully');
 * this.logger.error({ error: error.message }, 'Order creation failed');
 * ```
 */
@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService {
  private context: string;

  constructor(private readonly logger: PinoLogger) {}

  /**
   * Set context for all logs from this service instance
   * GOOD: Allows filtering logs by service/controller
   */
  setContext(context: string) {
    this.context = context;
    this.logger.setContext(context);
  }

  /**
   * Log informational message
   * GOOD: Use for successful operations, state changes
   * BAD: Don't log sensitive data (passwords, tokens, credit cards)
   */
  info(obj: object, message: string): void {
    this.logger.info(obj, message);
  }

  /**
   * Log warning message
   * GOOD: Use for recoverable errors, deprecated features
   */
  warn(obj: object, message: string): void {
    this.logger.warn(obj, message);
  }

  /**
   * Log error message
   * GOOD: Include error details, requestId for correlation
   * BAD: Don't include full stack traces in production (security risk)
   */
  error(obj: object, message: string): void {
    this.logger.error(obj, message);
  }

  /**
   * Log debug message
   * GOOD: Use for development debugging, disabled in production
   */
  debug(obj: object, message: string): void {
    this.logger.debug(obj, message);
  }

  /**
   * Log trace message
   * GOOD: Use for detailed execution flow, very verbose
   */
  trace(obj: object, message: string): void {
    this.logger.trace(obj, message);
  }
}

// BAD PRACTICE Examples:

// DON'T: Use console.log directly
// console.log('Order created:', orderId);

// DON'T: Log unstructured messages
// logger.info('Order ' + orderId + ' created with total ' + total);

// DON'T: Log sensitive data
// logger.info({ password: user.password }, 'User logged in');
// logger.info({ creditCard: payment.cardNumber }, 'Payment processed');

// GOOD PRACTICE Examples:

// DO: Use structured logging with context
// logger.info({ requestId, orderId, totalAmount, itemCount }, 'Order created successfully');

// DO: Include correlation IDs
// logger.error({ requestId, error: error.message }, 'Order creation failed');

// DO: Log business events
// logger.info({ requestId, orderId, status: 'shipped' }, 'Order status updated');
