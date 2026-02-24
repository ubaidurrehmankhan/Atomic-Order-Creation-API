import { useState } from 'react';
import { Button, Alert, Spinner } from '@/components/ui';
import { useOrders } from '../hooks/useOrders';
import type { Order } from '../types/order.types';

// GOOD: All 4 states handled (loading, error, empty, success)
export const OrderList = () => {
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const { data, isLoading, isError, error } = useOrders(cursor);

  // LOADING state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <Spinner size="lg" className="mx-auto text-lime-500" />
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  // ERROR state
  if (isError) {
    return (
      <Alert variant="error">
        <p className="font-semibold">Failed to load orders</p>
        <p className="text-sm mt-1">{error?.message || 'An error occurred'}</p>
      </Alert>
    );
  }

  // EMPTY state
  if (!data || data.orders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 className="mt-4 text-lg font-medium text-gray-900">No orders yet</h3>
        <p className="mt-2 text-sm text-gray-600">
          Create your first order using the form above.
        </p>
      </div>
    );
  }

  // SUCCESS state — Display orders
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {/* Desktop: Table view */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Order ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.orders.map((order) => (
                <OrderTableRow key={order.id} order={order} />
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile: Card view */}
        <div className="md:hidden divide-y divide-gray-200">
          {data.orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      </div>

      {/* Pagination */}
      {data.hasMore && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            onClick={() => setCursor(data.nextCursor || undefined)}
          >
            Load More
          </Button>
        </div>
      )}
    </div>
  );
};

// Table row component for desktop view
const OrderTableRow = ({ order }: { order: Order }) => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-purple-100 text-purple-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        {order.id.substring(0, 8)}...
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900">{order.customerName}</div>
        {order.customerEmail && (
          <div className="text-sm text-gray-500">{order.customerEmail}</div>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        ${order.totalAmount.toFixed(2)}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[order.status]}`}>
          {order.status}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {new Date(order.createdAt).toLocaleDateString()}
      </td>
    </tr>
  );
};

// Card component for mobile view
const OrderCard = ({ order }: { order: Order }) => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-purple-100 text-purple-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">{order.customerName}</p>
          {order.customerEmail && (
            <p className="text-xs text-gray-500">{order.customerEmail}</p>
          )}
        </div>
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusColors[order.status]}`}>
          {order.status}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <p className="text-gray-500">Order ID</p>
          <p className="font-medium text-gray-900">{order.id.substring(0, 8)}...</p>
        </div>
        <div>
          <p className="text-gray-500">Total</p>
          <p className="font-medium text-gray-900">${order.totalAmount.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-gray-500">Items</p>
          <p className="font-medium text-gray-900">{order.items.length}</p>
        </div>
        <div>
          <p className="text-gray-500">Created</p>
          <p className="font-medium text-gray-900">{new Date(order.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
};
