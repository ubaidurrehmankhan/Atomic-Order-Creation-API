import { z } from 'zod';

/**
 * Order Item DTO Schema
 *
 * GOOD: Comprehensive validation with business constraints
 * - productName: Required, 1-200 characters
 * - productSku: Optional, max 50 characters
 * - quantity: Integer, 1-10000 (prevents overflow)
 * - unitPrice: Decimal, 0.01-999999.99 (prevents negative prices)
 */
export const orderItemSchema = z.object({
  productName: z
    .string()
    .min(1, 'Product name is required')
    .max(200, 'Product name must be less than 200 characters'),
  productSku: z
    .string()
    .max(50, 'Product SKU must be less than 50 characters')
    .optional(),
  quantity: z
    .number()
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .max(10000, 'Quantity cannot exceed 10,000'),
  unitPrice: z
    .number()
    .min(0.01, 'Unit price must be at least 0.01')
    .max(999999.99, 'Unit price cannot exceed 999,999.99'),
});

export type OrderItemDto = z.infer<typeof orderItemSchema>;

/**
 * Create Order DTO Schema
 *
 * GOOD: Input validation at API boundary
 * - customerName: Required, 1-200 characters
 * - customerEmail: Optional, valid email format or empty string
 * - items: Array of 1-100 items (prevents abuse)
 *
 * BAD PRACTICE: Don't trust client-provided totals
 * Server MUST calculate lineTotal and totalAmount
 */
export const createOrderSchema = z.object({
  customerName: z
    .string()
    .min(1, 'Customer name is required')
    .max(200, 'Customer name must be less than 200 characters'),
  customerEmail: z
    .string()
    .email('Invalid email format')
    .or(z.literal(''))
    .optional(),
  items: z
    .array(orderItemSchema)
    .min(1, 'At least one item is required')
    .max(100, 'Cannot exceed 100 items per order'),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>;

/**
 * DTO Parser
 *
 * GOOD: Throws ZodError on validation failure
 * Use in controller: const dto = CreateOrderDto.parse(body);
 *
 * ZodError includes:
 * - Field-level error messages
 * - Path to invalid field
 * - Validation constraint violated
 */
export const CreateOrderDto = {
  parse: (data: unknown): CreateOrderDto => createOrderSchema.parse(data),
};

// BAD PRACTICE Examples:

// DON'T: Type assertion without validation
// const dto = body as CreateOrderDto; // No validation, runtime errors possible

// DON'T: Accept client-provided totals
// const schema = z.object({
//   items: z.array(orderItemSchema),
//   totalAmount: z.number(), // BAD: Client could manipulate total
// });

// DON'T: Weak validation
// const schema = z.object({
//   customerName: z.string(), // No min/max constraints
//   items: z.array(z.any()), // No item validation
// });
