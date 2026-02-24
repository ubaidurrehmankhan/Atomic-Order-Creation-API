import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { LoggerService } from './common/logging/logger.service';
import { successResponse } from './common/utils/response.util';

@Controller()
export class AppController {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(AppController.name);
  }

  // GOOD: Health check endpoint with request ID correlation
  // Demonstrates:
  // - Request ID from interceptor
  // - Response envelope pattern
  // - Structured logging
  @Get('health')
  getHealth(@Req() req: Request) {
    const requestId = (req as any).id;

    this.logger.info(
      { requestId, endpoint: '/health' },
      'Health check requested',
    );

    return successResponse(
      {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'orders-api',
        version: '1.0.0',
      },
      requestId,
    );
  }

  // BAD: Would be health check without envelope and logging
  // @Get('health')
  // getHealth() {
  //   return { status: 'ok' }; // No requestId, no logging, no envelope
  // }
}
