import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { getInitialState, type AdvancedTestState } from '../fixtures/arrays';
const { useCogsState } = createCogsState({ advancedTestState: getInitialState() });
describe('Shadow Store Edge Cases and Stress Tests', () => {
  let setter: StateObject<AdvancedTestState>;

  beforeEach(() => {
    setter = renderHook(() => useCogsState('advancedTestState', { reactiveType: 'none' })).result
      .current;
    setter.$revertToInitialState();
  });

  it('should handle multiple rapid inserts and maintain correct shadow store state', () => {
    const initialCount = setter.products.$get().length;

    for (let i = 0; i < 10; i++) {
      setter.products.$insert({
        id: `rapid-${i}`,
        name: `Rapid Product ${i}`,
        category: 'electronics',
        price: 100 + i,
        inStock: true,
      });
    }

    expect(setter.products.$get().length).toBe(initialCount + 10);

    // Verify all items are accessible
    for (let i = 0; i < 10; i++) {
      const item = setter.products.$findWith('id', `rapid-${i}`);
      expect(item?.$get().name).toBe(`Rapid Product ${i}`);
    }
  });

  it('should handle alternating insert/cut operations', () => {
    const initialCount = setter.products.$get().length;

    // Insert 5 items
    for (let i = 0; i < 5; i++) {
      setter.products.$insert({
        id: `alt-${i}`,
        name: `Alt Product ${i}`,
        category: 'books',
        price: 50 + i,
        inStock: false,
      });
    }
    // Remove every other item
    setter.products.$findWith('id', 'alt-1')?.$cutThis();
    setter.products.$findWith('id', 'alt-3')?.$cutThis();

    expect(setter.products.$get().length).toBe(initialCount + 3);
    expect(setter.products.$findWith('id', 'alt-0')).toBeDefined();
    expect(setter.products.$findWith('id', 'alt-2')).toBeDefined();
    expect(setter.products.$findWith('id', 'alt-4')).toBeDefined();
  });

  it('should handle moving items between filtered sets', () => {
    // --- SETUP ---
    // Get initial state of the filters

    const initialElectronics = setter.products.$filter((p) => p.category === 'electronics');
    const initialBooks = setter.products.$filter((p) => p.category === 'books');

    const initialElectronicsCount = initialElectronics.$get().length;
    const initialBooksCount = initialBooks.$get().length;

    // --- ACTION ---
    // Change a book to an electronic
    setter.products.$findWith('id', 'p3')?.category.$update('electronics');

    // --- ASSERTION ---
    // **CRUCIAL STEP**: Re-run the filters to get the new, updated views
    const currentElectronics = setter.products.$filter((p) => p.category === 'electronics');
    const currentBooks = setter.products.$filter((p) => p.category === 'books');

    // Now, test the results of the NEW filters
    expect(currentElectronics.$get().length).toBe(initialElectronicsCount + 1);
    expect(currentBooks.$get().length).toBe(initialBooksCount - 1);

    // You can also verify the specific item is in the new set
    expect(currentElectronics.$get().some((p) => p.id === 'p3')).toBe(true);
    expect(currentBooks.$get().some((p) => p.id === 'p3')).toBe(false);
  });

  it('should maintain selection state across filter changes', () => {
    // Select an item
    setter.products.$findWith('id', 'p4')?.$setSelected(true);

    // Create filtered view that includes selected item
    let electronics = setter.products.$filter((p) => p.category === 'electronics');

    expect(electronics.$getSelected()?.$get().id).toBe('p4');

    // Change the selected item's category so it's filtered out
    setter.products.$findWith('id', 'p4')?.category.$update('books');
    electronics = setter.products.$filter((p) => {
      return p.category === 'electronics';
    });

    // Electronics filter should no longer have a selection
    expect(electronics.$getSelected()?.$get()).toBeUndefined();

    // But the main array still knows what's selected
    expect(setter.products.$getSelected()?.$get().id).toBe('p4');
  });

  it('should handle sorting with duplicate values', () => {
    // Add items with duplicate prices
    setter.products.$insert({
      id: 'dup1',
      name: 'Dup 1',
      category: 'books',
      price: 50,
      inStock: true,
    });
    setter.products.$insert({
      id: 'dup2',
      name: 'Dup 2',
      category: 'books',
      price: 50,
      inStock: true,
    });
    setter.products.$insert({
      id: 'dup3',
      name: 'Dup 3',
      category: 'books',
      price: 50,
      inStock: true,
    });

    const sorted = setter.products.$sort((a, b) => a.price - b.price);
    const sortedPrices = sorted.$get().map((p) => p.price);

    // Should be sorted with all 50s together
    expect(sortedPrices.filter((p) => p === 50).length).toBe(3);

    // Updating one of the duplicates
    sorted.$findWith('id', 'dup2')?.price.$update(51);

    // Re-sort and verify order changed
    const reSorted = setter.products.$sort((a, b) => a.price - b.price);
    const dup2Index = reSorted.$get().findIndex((p) => p.id === 'dup2');
    const dup1Index = reSorted.$get().findIndex((p) => p.id === 'dup1');
    expect(dup2Index).toBeGreaterThan(dup1Index);
  });

  it('should handle complex array transformations', () => {
    // Get all products, group by category, then flatten back
    const byCategory = {
      electronics: setter.products.$filter((p) => p.category === 'electronics'),
      books: setter.products.$filter((p) => p.category === 'books'),
      apparel: setter.products.$filter((p) => p.category === 'apparel'),
    };

    // Modify each category differently
    byCategory.electronics.$map((setter) => {
      setter.price.$update((p) => p * 0.9); // 10% discount
    });

    byCategory.books.$map((setter) => {
      setter.inStock.$update(true); // All books in stock
    });

    byCategory.apparel.$map((setter) => {
      setter.name.$update((n) => `Sale: ${n}`); // Add sale prefix
    });
    // Verify transformations
    const final = setter.products.$get();
    expect(final.find((p) => p.id === 'p1')?.price).toBe(1080); // 1200 * 0.9
    expect(final.find((p) => p.id === 'p3')?.inStock).toBe(true);
    expect(final.find((p) => p.id === 'p2')?.name).toBe('Sale: T-Shirt');
  });
});
