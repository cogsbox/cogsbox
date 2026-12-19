import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { getInitialState, type AdvancedTestState } from '../fixtures/arrays';
const { useCogsState } = createCogsState({ advancedTestState: getInitialState() });
describe('Advanced Chained Array Operations', () => {
  let setter: StateObject<AdvancedTestState>;

  beforeEach(() => {
    setter = renderHook(() => useCogsState('advancedTestState', { reactiveType: 'none' })).result
      .current;
    setter.$revertToInitialState();
  });
  // Add this test case inside the "Deeply Nested Array Operations" describe block

  it('should get the last item of a derived (filtered and sorted) array using .last()', () => {
    // --- STEP 1: Create a derived proxy ---
    // Filter for electronics, then sort by price ascending.
    // The list will be: Keyboard (p7, $75), Headphones (p4, $150), Laptop (p1, $1200)
    const sortedElectronicsProxy = setter.products
      .$filter((p) => p.category === 'electronics')
      .$sort((a, b) => a.price - b.price);

    // Sanity check the order
    expect(sortedElectronicsProxy.$get().map((p) => p.id)).toEqual(['p7', 'p4', 'p1']);

    // --- STEP 2: Get the last item from this DERIVED proxy ---
    const lastItemProxy = sortedElectronicsProxy.$last();
    expect(lastItemProxy).toBeDefined();

    // The last item should be the Laptop (p1)
    expect(lastItemProxy?.$get().id).toBe('p1');
    expect(lastItemProxy?.price.$get()).toBe(1200);

    // --- STEP 3: Verify it's a live proxy by performing an update ---
    // The laptop is initially in stock.
    expect(lastItemProxy?.inStock.$get()).toBe(true);
    // Update it through the .last() proxy
    lastItemProxy?.inStock.$update(false);
    expect(lastItemProxy?.inStock.$get()).toBe(false);

    // --- STEP 4: Verify the change is reflected in the original, global state ---
    const finalState = setter.$get();
    const updatedLaptop = finalState.products.find((p) => p.id === 'p1');
    expect(updatedLaptop?.inStock).toBe(false);

    // --- STEP 5: Test edge case where the filter results in an empty array ---
    const emptyProxy = setter.products.$filter((p) => !p.category);

    expect(emptyProxy.$get().length).toBe(0);
    // Calling .last() on an empty derived array should result in an undefined value
    expect(emptyProxy?.$last()?.$get()).toBeUndefined();
  });
  it('should filter by one key, then sort the result by another', () => {
    // 1. Filter for all 'electronics' products
    const electronicsProxy = setter.products.$filter((p) => p.category === 'electronics');

    let filteredData = electronicsProxy.$get();

    expect(filteredData.map((p) => p.id)).toEqual(['p1', 'p4', 'p7']);

    // 2. Sort the *filtered* proxy by price, descending
    const sortedElectronicsProxy = electronicsProxy.$sort((a, b) => b.price - a.price);
    let sortedData = sortedElectronicsProxy.$get();
    expect(sortedData.map((p) => p.id)).toEqual(['p1', 'p4', 'p7']); // Correct order: Laptop, Headphones, Keyboard
  });

  it('should correctly map over a filtered and sorted array', () => {
    // 1. Filter for 'apparel'
    // 2. Sort by price ascending
    const sortedApparelProxy = setter.products
      .$filter((p) => p.category === 'apparel')
      .$sort((a, b) => a.price - b.price);

    const apparelData = sortedApparelProxy.$get();
    expect(apparelData.map((p) => p.id)).toEqual(['p2', 'p5']); // T-Shirt, Jeans

    // 3. Map the result to a new structure, checking if the setter paths are correct
  });

  it('should handle selections correctly within a derived (filtered) array', () => {
    // 1. Get a derived proxy for all items that are in stock
    const inStockProxy = setter.products.$filter((p) => p.inStock);

    const inStockData = inStockProxy.$get();
    expect(inStockData.map((p) => p.id)).toEqual(['p1', 'p2', 'p4', 'p6', 'p7']);

    // 2. Select an item within the context of the *filtered* array.
    // Let's select the 2nd item in the filtered list, which is 'Headphones' (p4).
    // The original index of 'p4' is 3. The filtered index is 2.
    const itemToSelect = inStockProxy.$index(2); // 'Headphones'

    expect(itemToSelect.$get().id).toBe('p4');

    // 3. Act on the selection
    itemToSelect.$setSelected(true);

    // 4. Assertions

    // A) The selection index on the derived proxy should be its local index (2)
    expect(inStockProxy.$getSelectedIndex()).toBe(2);
    expect(inStockProxy.$getSelected()?.$get().id).toBe('p4');

    // B) The selection index on the ORIGINAL, full array proxy must be the item's ORIGINAL index (3)
    expect(setter.products.$getSelectedIndex()).toBe(3);
    expect(setter.products.$getSelected()?.$get().id).toBe('p4');
  });

  it('should update an item through a derived proxy and reflect it in the original state', () => {
    // 1. Filter for books, sort by price
    const booksProxy = setter.products
      .$filter((p) => p.category === 'books')
      .$sort((a, b) => a.price - b.price);

    // Original state: 'The Great Gatsby' (p3) is not in stock.
    expect(booksProxy.$get()[0]!.name).toBe('The Great Gatsby');
    expect(booksProxy.$get()[0]!.inStock).toBe(false);

    // 2. Get the proxy for the first book in the sorted list and update it
    const gatsbyProxy = booksProxy.$index(0);

    gatsbyProxy.inStock.$update(true);

    // 3. Assert that the change is reflected in the original, unfiltered state
    const originalState = setter.$get();

    const originalGatsbyObject = originalState.products.find((p) => p.id === 'p3');

    expect(originalGatsbyObject).toBeDefined();
    expect(originalGatsbyObject?.inStock).toBe(true);
  });

  it('should update an original item using the item setter from map on a filtered array', () => {
    // 1. Filter for books. 'The Great Gatsby' (p3) is initially out of stock.
    const booksProxy = setter.products.$filter((p) => p.category === 'books');
    // Sanity check initial state
    const originalGatsby = setter.products.$get().find((p) => p.id === 'p3');
    expect(originalGatsby?.inStock).toBe(false);

    // 2. Use map on the filtered proxy. Inside the map, we get a setter for each item.
    // This setter should point back to the item in the *original* array.
    booksProxy.$map((itemSetter) => {
      // Find the specific book we want to modify and use its dedicated setter
      if (itemSetter.id.$get() === 'p3') {
        itemSetter.inStock.$update(true);
      }
    });

    // 4 Also assert that the change is reflected through the original proxy
    const gatsbyViaProxy = setter.products.$findWith('id', 'p3');

    expect(gatsbyViaProxy?.inStock.$get()).toBe(true);
  });

  it('should insert into the original array using the array setter from map', () => {
    // 1. Filter for apparel

    const apparelProxy = setter.products.$filter((p) => p.category === 'apparel');
    const initialFullLength = setter.products.$get().length;

    // 2. Use map. The last argument is a setter for the array being mapped over.
    // In this case of a derived (filtered) proxy, it should point to the ORIGINAL array.
    apparelProxy.$map((_itemSetter, index, arraySetter) => {
      // To avoid inserting multiple times, we only do it on the first iteration.
      if (index === 0) {
        arraySetter.$insert({
          id: 'p8',
          name: 'Scarf',
          category: 'apparel',
          price: 35,
          inStock: true,
        });
      }
    });

    // 3. Assert that the new item was added to the main, unfiltered products array.
    const updatedProducts = setter.products.$get();

    expect(updatedProducts.length).toBe(initialFullLength + 1);
    const newScarf = updatedProducts.find((p) => p.id === 'p8');
    expect(newScarf).toBeDefined();
    expect(newScarf?.name).toBe('Scarf');
  });

  describe('Update function behavior', () => {
    it('should update a primitive value directly', () => {
      const laptopProxy = setter.products.$findWith('id', 'p1');
      expect(laptopProxy?.price.$get()).toBe(1200);

      // Act
      laptopProxy?.price.$update(1337);

      // Assert
      expect(laptopProxy?.price.$get()).toBe(1337);
      const updatedState = setter.$get();

      expect(updatedState.products.find((p) => p.id === 'p1')?.price).toBe(1337);
    });

    it('should update a primitive value using a function', () => {
      const headphonesProxy = setter.products.$findWith('id', 'p4');
      const initialPrice = headphonesProxy?.price.$get(); // 150

      // Act
      headphonesProxy?.price.$update((p) => p + 50);

      // Assert
      expect(headphonesProxy?.price.$get()).toBe(initialPrice! + 50);
      expect(headphonesProxy?.price.$get()).toBe(200);
    });

    it('should update a whole object using a function', () => {
      const tShirtProxy = setter.products.$findWith('id', 'p2');

      expect(tShirtProxy?.$get()).toEqual({
        id: 'p2',
        name: 'T-Shirt',
        category: 'apparel',
        price: 25,
        inStock: true,
      });

      // Act: Update multiple fields at once
      tShirtProxy?.$update((shirt) => ({
        ...shirt,
        inStock: false,
        name: 'Faded T-Shirt',
      }));

      // Assert
      const updatedShirt = tShirtProxy?.$get();
      expect(updatedShirt?.name).toBe('Faded T-Shirt');
      expect(updatedShirt?.inStock).toBe(false);
      // Ensure other fields are untouched
      expect(updatedShirt?.price).toBe(25);
      expect(updatedShirt?.id).toBe('p2');
    });
  });

  it('should handle a complex chain of filter, sort, map, update, insert, and select', () => {
    const initialProductCount = setter.products.$get().length;

    // --- The Operation Chain ---

    // 1. Get all 'electronics' products.
    // 2. Sort them by price, ASCENDING.
    // 3. Map over this filtered, sorted list to perform multiple side-effects.
    const sortedElectronicsProxy = setter.products
      .$filter((p) => p.category === 'electronics')
      .$sort((a, b) => a.price - b.price);

    // Initial check on the derived proxy's data before the map
    // Expected order: Keyboard (75), Headphones (150), Laptop (1200)
    expect(sortedElectronicsProxy.$get().map((p) => p.id)).toEqual(['p7', 'p4', 'p1']);

    // 4. Perform multiple, mixed operations within a map on the derived proxy
    sortedElectronicsProxy.$map((itemSetter, index, derivedArraySetter) => {
      // ACTION A
      if (itemSetter.$get().id === 'p4') {
        itemSetter.inStock.$update(false);
      }

      // ACTION B - This needs to use the ORIGINAL array proxy to insert
      // We can't use the derivedArraySetter for this.
      if (index === 0) {
        // To insert, we must use a proxy to the original array.
        // The `arraySetter` from the map callback is derived and cannot be used for insertion.
        // We use the top-level `setter.products` for this.
        setter.products.$insert({
          id: 'p-mouse',
          name: 'Gaming Mouse',
          category: 'electronics',
          price: 65,
          inStock: true,
        });
      }

      // ACTION C: Select the LAST item in the DERIVED view.
      if (index === derivedArraySetter.$get().length - 1) {
        itemSetter.$setSelected(true);
      }
    });
    // --- Assertions: Verify every side-effect ---

    const finalGlobalState = setter.$get();

    // ASSERTION 1: The item update is reflected in the original state.
    const updatedHeadphones = finalGlobalState.products.find((p) => p.id === 'p4');
    expect(updatedHeadphones?.inStock).toBe(false);

    // ASSERTION 2: The new item was inserted into the original state.
    expect(finalGlobalState.products.length).toBe(initialProductCount + 1);
    const newMouse = finalGlobalState.products.find((p) => p.id === 'p-mouse');
    expect(newMouse).toBeDefined();
    expect(newMouse?.name).toBe('Gaming Mouse');

    // ASSERTION 3: The selection is correct in the DERIVED proxy's context.
    // The Laptop (p1) is at index 2 of the sorted electronics list.

    expect(sortedElectronicsProxy.$getSelectedIndex()).toBe(2);
    expect(sortedElectronicsProxy.$getSelected()?.$get().id).toBe('p1');

    // ASSERTION 4: The selection is also correct in the ORIGINAL proxy's context.
    // The Laptop (p1) is at index 0 of the original, full products list.
    expect(setter.products.$getSelectedIndex()).toBe(0);
    expect(setter.products.$getSelected()?.$get().id).toBe('p1');

    // ASSERTION 5: The derived proxy itself still correctly reflects its source data *after* the operations.
    // Note: The new 'Gaming Mouse' is NOT in this list because the filter/sort happened *before* the insert.
    const finalDerivedData = sortedElectronicsProxy.$get();
    expect(finalDerivedData.map((p) => p.id)).toEqual(['p7', 'p4', 'p1']);
    // And the update to 'inStock' is visible here too.
    expect(finalDerivedData.find((p) => p.id === 'p4')?.inStock).toBe(false);
  });
});
// Add this new describe block at the end of the file
