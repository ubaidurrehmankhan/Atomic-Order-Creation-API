import { Control, useController } from 'react-hook-form';
import { Button, Input } from '@/components/ui';

interface OrderItemRowProps {
  index: number;
  control: Control<any>;
  onRemove: () => void;
  isOnlyItem: boolean;
}

// GOOD: Dynamic form row with validation errors displayed inline
export const OrderItemRow = ({ index, control, onRemove, isOnlyItem }: OrderItemRowProps) => {
  // Use useController to access field state and errors
  const { field: productNameField, fieldState: productNameState } = useController({
    name: `items.${index}.productName`,
    control,
  });

  const { field: productSkuField, fieldState: productSkuState } = useController({
    name: `items.${index}.productSku`,
    control,
  });

  const { field: quantityField, fieldState: quantityState } = useController({
    name: `items.${index}.quantity`,
    control,
  });

  const { field: unitPriceField, fieldState: unitPriceState } = useController({
    name: `items.${index}.unitPrice`,
    control,
  });

  return (
    <div className="grid grid-cols-12 gap-4 items-start p-4 bg-gray-50 rounded-md">
      {/* Product Name */}
      <div className="col-span-12 sm:col-span-4">
        <Input
          {...productNameField}
          label="Product Name"
          placeholder="Widget"
          error={productNameState.error?.message}
        />
      </div>

      {/* Product SKU (Optional) */}
      <div className="col-span-12 sm:col-span-3">
        <Input
          {...productSkuField}
          label="SKU (Optional)"
          placeholder="WDG-001"
          error={productSkuState.error?.message}
        />
      </div>

      {/* Quantity */}
      <div className="col-span-6 sm:col-span-2">
        <Input
          {...quantityField}
          type="number"
          label="Quantity"
          placeholder="1"
          min="1"
          error={quantityState.error?.message}
        />
      </div>

      {/* Unit Price */}
      <div className="col-span-6 sm:col-span-2">
        <Input
          {...unitPriceField}
          type="number"
          label="Unit Price"
          placeholder="29.99"
          step="0.01"
          min="0"
          error={unitPriceState.error?.message}
        />
      </div>

      {/* Remove Button */}
      <div className="col-span-12 sm:col-span-1 flex items-end">
        <Button
          type="button"
          variant="danger"
          onClick={onRemove}
          disabled={isOnlyItem}
          className="w-full sm:w-auto"
          title={isOnlyItem ? 'Cannot remove the only item' : 'Remove item'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span className="sr-only">Remove</span>
        </Button>
      </div>
    </div>
  );
};
