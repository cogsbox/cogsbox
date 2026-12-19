import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { getOrdersInitialState, type OrdersTestState } from '../fixtures/arrays';
const { useCogsState } = createCogsState({ ordersTestState: getOrdersInitialState() });
describe('Nested Arrays Filter and Sort', () => {
  let setter: StateObject<OrdersTestState>;

  beforeEach(() => {
    setter = renderHook(() => useCogsState('ordersTestState', { reactiveType: 'none' })).result
      .current;
    setter.$revertToInitialState();
  });

  it('should filter and sort both outer and inner arrays independently', () => {
    // OUTER ARRAY: Filter orders to only get high-value orders (total >= 100)
    const highValueOrdersProxy = setter.orders.$filter((order) => order.total >= 100);
    const highValueOrders = highValueOrdersProxy.$get();

    // Should have 2 high-value orders: order-1 (Alice $125) and order-3 (Charlie $200)
    expect(highValueOrders.length).toBe(2);
    expect(highValueOrders.map((o) => o.customerName).sort()).toEqual(['Alice', 'Charlie']);

    // OUTER ARRAY: Sort high-value orders by total (descending)
    const sortedHighValueOrdersProxy = highValueOrdersProxy.$sort((a, b) => b.total - a.total);
    const sortedHighValueOrders = sortedHighValueOrdersProxy.$get();

    // Should be ordered: Charlie ($200), Alice ($125)
    expect(sortedHighValueOrders.map((o) => o.customerName)).toEqual(['Charlie', 'Alice']);
    expect(sortedHighValueOrders.map((o) => o.total)).toEqual([200, 125]);

    // INNER ARRAYS: Now filter each order's items independently
    // For Charlie's order (first in sorted list), get expensive items (price >= 50)
    const charlieExpensiveItemsProxy = sortedHighValueOrdersProxy
      .$index(0)
      .items.$filter((item) => item.price >= 50);
    const charlieExpensiveItems = charlieExpensiveItemsProxy.$get();

    // Should have 2 items: Monitor ($150) and Keyboard ($50)
    expect(charlieExpensiveItems.length).toBe(2);
    expect(charlieExpensiveItems.map((item) => item.name).sort()).toEqual(['Keyboard', 'Monitor']);

    // Sort Charlie's expensive items by price (ascending)
    const charlieSortedItemsProxy = charlieExpensiveItemsProxy.$sort((a, b) => a.price - b.price);
    const charlieSortedItems = charlieSortedItemsProxy.$get();

    expect(charlieSortedItems.map((item) => item.name)).toEqual(['Keyboard', 'Monitor']);
    expect(charlieSortedItems.map((item) => item.price)).toEqual([50, 150]);

    // For Alice's order (second in sorted list), get bulk items (quantity >= 2)
    const aliceBulkItemsProxy = sortedHighValueOrdersProxy
      .$index(1)
      .items.$filter((item) => item.quantity >= 2);
    const aliceBulkItems = aliceBulkItemsProxy.$get();

    // Should have 1 item: Mouse (quantity 2)
    expect(aliceBulkItems.length).toBe(1);
    expect(aliceBulkItems[0]!.name).toBe('Mouse');
    expect(aliceBulkItems[0]!.quantity).toBe(2);

    // Sort Alice's bulk items by quantity (descending) - only one item but test the chaining
    const aliceSortedBulkItemsProxy = aliceBulkItemsProxy.$sort((a, b) => b.quantity - a.quantity);
    const aliceSortedBulkItems = aliceSortedBulkItemsProxy.$get();

    expect(aliceSortedBulkItems[0]!.name).toBe('Mouse');

    // Verify updates work through the deeply filtered/sorted chains
    const keyboardProxy = charlieSortedItemsProxy.$index(0); // Keyboard is first after sort
    expect(keyboardProxy.name.$get()).toBe('Keyboard');

    keyboardProxy.price.$update(65);

    // Verify the change is reflected in the original state
    const originalState = setter.$get();
    const updatedKeyboard = originalState.orders
      .find((o) => o.customerName === 'Charlie')
      ?.items.find((i) => i.name === 'Keyboard');
    expect(updatedKeyboard?.price).toBe(65);

    // Verify the change is also reflected through other proxy paths
    expect(charlieExpensiveItemsProxy.$get().find((item) => item.name === 'Keyboard')?.price).toBe(
      65,
    );
  });
});
// Replace the previous helper methods tests with this corrected block
