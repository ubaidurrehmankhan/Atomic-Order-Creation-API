import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'pino-nestjs';
import { v4 as uuidv4 } from 'uuid';
import { AppController } from './app.controller';
import { DatabaseConfig } from './config/database.config';
import { CommonModule } from './common/common.module';
import { env } from './config/env.config';
import { OrdersModule } from './features/orders/orders.module';

// GOOD: Root application module with infrastructure setup
// - ConfigModule: Environment validation with Zod
// - TypeORM: Database connection with migrations
// - LoggerModule: Pino structured logging with request ID correlation
// - CommonModule: Global services (LoggerService)
@Module({
  imports: [
    // GOOD: Load and validate environment variables
    ConfigModule.forRoot({
      isGlobal: true, // Make env available everywhere
      validate: () => env, // Zod validation from env.config.ts
    }),

    // GOOD: TypeORM setup with factory pattern
    TypeOrmModule.forRootAsync({
      useClass: DatabaseConfig,
    }),

    // GOOD: Pino logger with request ID correlation
    LoggerModule.forRoot({
      pinoHttp: {
        // GOOD: Custom request ID generation
        // Use X-Request-ID header if present, otherwise generate UUID
        genReqId: (req) => {
          return req.headers['x-request-id'] || uuidv4();
        },
        // GOOD: Customize log serialization
        serializers: {
          req: (req) => ({
            id: req.id,
            method: req.method,
            url: req.url,
          }),
          res: (res) => ({
            statusCode: res.statusCode,
          }),
        },
        // GOOD: Development vs production logging
        level: env.NODE_ENV === 'production' ? 'info' : 'debug',
        // GOOD: Disable auto-logging in development for cleaner output
        autoLogging: env.NODE_ENV === 'production',
      },
    }),

    // GOOD: Global common module (LoggerService, etc.)
    CommonModule,

    // GOOD: Orders feature module (controllers + services)
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
