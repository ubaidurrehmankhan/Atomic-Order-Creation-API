import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input, Alert } from '@/components/ui';
import { OrderItemRow } from './OrderItemRow';
import { useCreateOrder } from '../hooks/useOrders';
import { createOrderSchema, type CreateOrderFormData } from '../schemas/orderForm.schema';

// GOOD: All 4 async states handled explicitly (empty, loading, error, success)
export const OrderForm = () => {
  const { mutate, isPending, isError, isSuccess, error, data, reset: resetMutation } = useCreateOrder();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset: resetForm,
  } = useForm<CreateOrderFormData>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      items: [{ productName: '', productSku: '', quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  // GOOD: Validation before mutation
  const onSubmit = (formData: CreateOrderFormData) => {
    mutate(formData);
  };

  const handleCreateAnother = () => {
    resetForm();
    resetMutation();
  };

  // SUCCESS state — Show order details and "Create Another" button
  if (isSuccess && data) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Alert variant="success">
          <div className="space-y-2">
            <p className="font-semibold">Order created successfully!</p>
            <div className="text-sm space-y-1">
              <p><strong>Order ID:</strong> {data.id}</p>
              <p><strong>Customer:</strong> {data.customerName}</p>
              {data.customerEmail && <p><strong>Email:</strong> {data.customerEmail}</p>}
              <p><strong>Total Amount:</strong> ${data.totalAmount.toFixed(2)}</p>
              <p><strong>Status:</strong> {data.status}</p>
              <p><strong>Items:</strong> {data.items.length}</p>
            </div>
          </div>
        </Alert>
        <Button onClick={handleCreateAnother} className="w-full">
          Create Another Order
        </Button>
      </div>
    );
  }

  // EMPTY/LOADING/ERROR state — Main form
  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ERROR state */}
        {isError && error && (
          <Alert variant="error">
            <p className="font-semibold">Order creation failed</p>
            <p className="text-sm mt-1">{error.message}</p>
          </Alert>
        )}

        {/* Customer Information */}
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Customer Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              {...register('customerName')}
              label="Customer Name"
              placeholder="John Doe"
              error={errors.customerName?.message}
              disabled={isPending}
            />
            
            <Input
              {...register('customerEmail')}
              label="Email (Optional)"
              type="email"
              placeholder="john@example.com"
              error={errors.customerEmail?.message}
              disabled={isPending}
            />
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Order Items</h2>
            <Button
              type="button"
              variant="secondary"
              onClick={() => append({ productName: '', productSku: '', quantity: 1, unitPrice: 0 })}
              disabled={isPending || fields.length >= 100}
            >
              Add Item
            </Button>
          </div>

          {errors.items?.message && (
            <p className="text-sm text-red-600">{errors.items.message}</p>
          )}

          <div className="space-y-4">
            {fields.map((field, index) => (
              <OrderItemRow
                key={field.id}
                index={index}
                control={control}
                onRemove={() => remove(index)}
                isOnlyItem={fields.length === 1}
              />
            ))}
          </div>
        </div>

        {/* Submit Button — LOADING state */}
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
            isLoading={isPending}
            className="w-full md:w-auto px-8"
          >
            {isPending ? 'Creating Order...' : 'Create Order'}
          </Button>
        </div>
      </form>
    </div>
  );
};
