import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: Create orders and order_items tables
 *
 * GOOD: Comprehensive schema with constraints, indexes, and proper relationships
 * - Orders table: Core order data with idempotency support
 * - Order items table: Line items with FK to orders
 * - Status constraint: Enforces valid order states
 * - Indexes: Optimized for common access patterns
 */
export class CreateOrdersTable1737535200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create orders table
    await queryRunner.query(`
      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_name VARCHAR(200) NOT NULL,
        customer_email VARCHAR(255),
        total_amount DECIMAL(12,2) NOT NULL CHECK (total_amount >= 0),
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        idempotency_key VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        -- GOOD: Constraint ensures only valid statuses are allowed
        -- BAD: Without this, invalid states could cause bugs in business logic
        CONSTRAINT chk_status CHECK (
          status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
        )
      );

      -- GOOD: Unique index on idempotency_key prevents duplicate orders
      -- Already created by UNIQUE constraint above, but explicit for clarity
      CREATE UNIQUE INDEX idx_orders_idempotency_key ON orders(idempotency_key);

      -- GOOD: Composite index for customer order history queries
      -- Optimizes: SELECT * FROM orders WHERE customer_name = ? ORDER BY created_at DESC
      CREATE INDEX idx_orders_customer_created ON orders(customer_name, created_at DESC);

      -- GOOD: Index for status-based filtering
      -- Optimizes: SELECT * FROM orders WHERE status = ?
      CREATE INDEX idx_orders_status ON orders(status);

      -- GOOD: Index for chronological listing
      -- Optimizes: SELECT * FROM orders ORDER BY created_at DESC LIMIT ?
      CREATE INDEX idx_orders_created ON orders(created_at DESC);
    `);

    // Create order_items table
    await queryRunner.query(`
      CREATE TABLE order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL,
        product_name VARCHAR(200) NOT NULL,
        product_sku VARCHAR(50),
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price DECIMAL(12,2) NOT NULL CHECK (unit_price >= 0),
        line_total DECIMAL(12,2) NOT NULL CHECK (line_total >= 0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        -- GOOD: Foreign key with CASCADE delete
        -- When order is deleted, items are automatically removed
        CONSTRAINT fk_order_items_order
          FOREIGN KEY (order_id)
          REFERENCES orders(id)
          ON DELETE CASCADE
      );

      -- CRITICAL: Index on FK for join performance
      -- BAD: Without this, joins between orders and items are O(n)
      -- GOOD: With this, joins are O(log n) using index scan
      CREATE INDEX idx_order_items_order_id ON order_items(order_id);
    `);

    // GOOD: Trigger for updating updated_at timestamp automatically
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';

      CREATE TRIGGER update_orders_updated_at
        BEFORE UPDATE ON orders
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // GOOD: Rollback in reverse order to avoid FK constraint violations
    await queryRunner.query(`DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS update_updated_at_column();`);
    await queryRunner.query(`DROP TABLE IF EXISTS order_items CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS orders CASCADE;`);
  }
}
