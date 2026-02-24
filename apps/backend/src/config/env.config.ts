import { z } from 'zod';

// GOOD: Comprehensive environment validation with Zod
// Validates all required environment variables at startup - fail fast principle
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .default('3000'),
  DATABASE_URL: z.string().url({
    message: 'DATABASE_URL must be a valid PostgreSQL connection string',
  }),
  // Optional for extensions
  RABBITMQ_URL: z.string().url().optional(),
});

export type Environment = z.infer<typeof envSchema>;

// Parse and validate environment variables immediately
// BAD: Accessing process.env directly without validation can cause runtime errors
// GOOD: Validation happens at module load, app fails to start if config is invalid
export const env = envSchema.parse(process.env);
