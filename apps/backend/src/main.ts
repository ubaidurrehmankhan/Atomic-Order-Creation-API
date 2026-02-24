import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';
import { LoggerService } from './common/logging/logger.service';
import { env } from './config/env.config';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // GOOD: Create NestJS application with Pino logger integration
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true, // Buffer logs until logger is ready
  });

  // GOOD: Get logger service instance for global error handler
  const loggerService = await app.resolve(LoggerService);
  loggerService.setContext('Application');

  // GOOD: Apply global request ID interceptor
  // Ensures every request has a unique ID for correlation
  app.useGlobalInterceptors(new RequestIdInterceptor());

  // GOOD: Apply global exception filter
  // Maps all errors to consistent response format
  app.useGlobalFilters(new HttpExceptionFilter(loggerService));

  // GOOD: Enable CORS for frontend integration
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  });

  // GOOD: Global prefix for API versioning (empty for root-level routes)
  app.setGlobalPrefix('');

  const port = env.PORT;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📊 Health check available at: http://localhost:${port}/health`);
  logger.log(`🌍 Environment: ${env.NODE_ENV}`);
}

bootstrap();
