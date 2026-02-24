import { z } from 'zod';

// GOOD: Validation schema matching CreateOrderDto contract
export const createOrderSchema = z.object({
  customerName: z
    .string()
    .min(1, 'Customer name is required')
    .max(100, 'Customer name must be less than 100 characters'),
  
  customerEmail: z
    .string()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  
  items: z
    .array(
      z.object({
        productName: z
          .string()
          .min(1, 'Product name is required')
          .max(100, 'Product name must be less than 100 characters'),
        
        productSku: z
          .string()
          .max(50, 'SKU must be less than 50 characters')
          .optional()
          .or(z.literal('')),
        
        quantity: z
          .coerce
          .number()
          .int('Quantity must be a whole number')
          .min(1, 'Quantity must be at least 1')
          .max(10000, 'Quantity must be less than 10,000'),
        
        unitPrice: z
          .coerce
          .number()
          .min(0.01, 'Unit price must be at least $0.01')
          .max(1000000, 'Unit price must be less than $1,000,000'),
      })
    )
    .min(1, 'At least one item is required')
    .max(100, 'Maximum 100 items per order'),
});

export type CreateOrderFormData = z.infer<typeof createOrderSchema>;
