import { Injectable } from '@nestjs/common';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';
import { env } from './env.config';

// GOOD: Centralized database configuration using factory pattern
// Implements TypeOrmOptionsFactory for NestJS integration
@Injectable()
export class DatabaseConfig implements TypeOrmOptionsFactory {
  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      url: env.DATABASE_URL,

      // CRITICAL: synchronize must be false - use migrations only
      // BAD: synchronize: true in production can cause data loss
      synchronize: false,

      // Migrations configuration
      migrations: [__dirname + '/../common/database/migrations/**/*{.ts,.js}'],
      migrationsRun: true, // Auto-run pending migrations on startup

      // Entity auto-loading
      entities: [__dirname + '/../**/*.entity{.ts,.js}'],

      // Logging configuration
      // GOOD: Enable logging in development for debugging
      // BAD: Verbose logging in production can impact performance
      logging: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],

      // Connection pool settings
      // GOOD: Reasonable defaults for connection pooling
      extra: {
        max: 10, // Maximum pool size
        min: 2, // Minimum pool size
        idleTimeoutMillis: 30000, // Close idle connections after 30s
        connectionTimeoutMillis: 5000, // Fail fast on connection timeout
      },
    };
  }
}
