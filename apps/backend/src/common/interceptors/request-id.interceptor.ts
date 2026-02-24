import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

/**
 * Request ID interceptor
 *
 * GOOD: Generates unique request ID for correlation across logs and responses
 * - Checks for existing X-Request-ID header (from client or load balancer)
 * - Generates new UUID if not present
 * - Attaches requestId to request object for use in services
 * - No modification of response needed (handled by response envelope)
 *
 * Usage:
 * - Automatically applied globally in main.ts
 * - Access in controllers: req.id
 * - Access in services: Pass requestId as parameter
 * - Appears in all logs via pino-http integration
 */
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    // GOOD: Check for existing request ID from client/proxy
    // This allows request tracing across multiple services
    const existingRequestId = request.headers['x-request-id'];

    // GOOD: Generate new UUID if not present
    const requestId = existingRequestId || uuidv4();

    // GOOD: Attach to request object for use in controllers/services
    request.id = requestId;

    // GOOD: Also set as header for consistency
    request.headers['x-request-id'] = requestId;

    // Continue with request handling
    return next.handle();
  }
}

// BAD PRACTICE Examples:

// DON'T: Use sequential integers (not unique across instances)
// let counter = 0;
// request.id = counter++;

// DON'T: Use timestamps (not unique for concurrent requests)
// request.id = Date.now().toString();

// DON'T: Forget to attach to request object
// const requestId = uuidv4(); // Generated but not stored

// GOOD PRACTICE Examples:

// DO: Use in controller
// @Post()
// async create(@Req() req: Request) {
//   const requestId = req.id;
//   await this.service.createOrder(dto, idempotencyKey, requestId);
// }

// DO: Use in service logging
// this.logger.info({ requestId, orderId }, 'Order created');

// DO: Include in response envelope
// return { data: order, requestId };
