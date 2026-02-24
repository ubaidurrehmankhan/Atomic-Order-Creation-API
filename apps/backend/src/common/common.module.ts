import { Module, Global } from '@nestjs/common';
import { LoggerService } from './logging/logger.service';

/**
 * Common module
 *
 * GOOD: Global module for shared services
 * - LoggerService: Available to all modules without explicit import
 * - Filters and Interceptors: Applied globally in main.ts
 *
 * @Global() decorator makes this module available everywhere
 */
@Global()
@Module({
  providers: [LoggerService],
  exports: [LoggerService],
})
export class CommonModule {}
