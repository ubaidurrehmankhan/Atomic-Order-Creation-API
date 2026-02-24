import { DataSource, DataSourceOptions } from 'typeorm';
import { env } from './env.config';

// GOOD: Standalone TypeORM configuration for CLI tools (migrations, etc.)
// This file is used by TypeORM CLI for running migrations outside of NestJS context
export const typeOrmConfig: DataSourceOptions = {
  type: 'postgres',
  url: env.DATABASE_URL,

  // CRITICAL: Never use synchronize in production
  synchronize: false,

  // Migrations
  migrations: [__dirname + '/../common/database/migrations/**/*{.ts,.js}'],

  // Entities
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],

  // Logging
  logging: env.NODE_ENV === 'development',
};

// GOOD: Export DataSource instance for TypeORM CLI
// Used for: npm run typeorm migration:run, migration:revert, etc.
export default new DataSource(typeOrmConfig);
