import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { AppError } from '../errors/app.error';
import { LoggerService } from '../logging/logger.service';

/**
 * Global exception filter
 *
 * GOOD: Centralized error handling with consistent response format
 * - Maps AppError to structured JSON responses
 * - Handles NestJS HttpExceptions
 * - Catches unexpected errors and maps infrastructure errors to retryable
 * - Logs all errors with requestId for correlation
 *
 * Response format:
 * ```json
 * {
 *   "error": {
 *     "code": "ORDER_CREATION_FAILED",
 *     "message": "Human-readable error",
 *     "details": { "field": "value" },
 *     "retryable": false
 *   },
 *   "requestId": "uuid"
 * }
 * ```
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(HttpExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = (request as any).id || 'unknown';

    // Handle AppError (domain errors)
    if (exception instanceof AppError) {
      this.logger.warn(
        {
          requestId,
          code: exception.code,
          message: exception.message,
          statusCode: exception.statusCode,
          retryable: exception.retryable,
        },
        'Application error occurred',
      );

      return response.status(exception.statusCode).json({
        error: {
          code: exception.code,
          message: exception.message,
          details: exception.details,
          retryable: exception.retryable,
        },
        requestId,
      });
    }

    // Handle NestJS HttpException
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      this.logger.warn(
        {
          requestId,
          statusCode: status,
          response: exceptionResponse,
        },
        'HTTP exception occurred',
      );

      return response.status(status).json({
        error: {
          code: 'HTTP_EXCEPTION',
          message:
            typeof exceptionResponse === 'string'
              ? exceptionResponse
              : (exceptionResponse as any)['message'] || 'HTTP exception',
          retryable: status >= 500, // 5xx errors are retryable
        },
        requestId,
      });
    }

    // Unexpected errors (map infrastructure errors to retryable)
    this.logger.error(
      {
        requestId,
        error: exception instanceof Error ? exception.message : 'Unknown error',
        stack: exception instanceof Error ? exception.stack : undefined,
      },
      'Unexpected error occurred',
    );

    // Map common infrastructure errors
    const errorMessage =
      exception instanceof Error ? exception.message : 'Internal server error';
    const isRetryable = this.isInfrastructureError(errorMessage);

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
        retryable: isRetryable,
      },
      requestId,
    });
  }

  /**
   * Determines if an error is infrastructure-related (retryable)
   *
   * GOOD: Infrastructure errors are transient and should be retried
   * - Database connection issues
   * - Network timeouts
   * - Service unavailability
   *
   * BAD: Business logic errors should NOT be retryable
   * - Validation errors
   * - Duplicate keys
   * - Not found errors
   */
  private isInfrastructureError(message: string): boolean {
    const retryablePatterns = [
      'ECONNREFUSED', // Database connection refused
      'ETIMEDOUT', // Operation timed out
      'ENOTFOUND', // DNS lookup failed
      'EHOSTUNREACH', // Host unreachable
      'Connection terminated', // Database connection lost
      'connection refused', // Generic connection error
      'timeout', // Generic timeout
      'ECONNRESET', // Connection reset by peer
      'socket hang up', // Socket closed unexpectedly
    ];

    return retryablePatterns.some((pattern) =>
      message.toLowerCase().includes(pattern.toLowerCase()),
    );
  }
}
