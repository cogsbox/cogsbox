import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { getComplexInitialState, type ComplexAppState } from '../fixtures/arrays';
const { useCogsState } = createCogsState({ complexApp: getComplexInitialState() });
describe('Deeply Nested Array Operations', () => {
  let setter: StateObject<ComplexAppState>;

  beforeEach(() => {
    // Use the new 'complexApp' state key
    setter = renderHook(() => useCogsState('complexApp', { reactiveType: 'none' })).result.current;
    setter.$revertToInitialState();
  });

  it('should find and update a nested property via a chained .$index().$findWith() call', () => {
    const instanceIndex = 0;
    const propertyToFindId = 'prop-b';
    // --- STEP 1: Test `.$index(instanceIndex)` ---
    const instanceProxy = setter.itemInstances.$index(instanceIndex);

    // Assert that we have a proxy and it points to the correct instance object.
    expect(instanceProxy).toBeDefined();
    expect(instanceProxy.id.$get()).toBe('inst-1');
    expect(instanceProxy.instance_name.$get()).toBe('First Instance');

    // --- STEP 2: Test accessing the `.properties` array from the instance proxy ---
    const propertiesProxy = instanceProxy.properties;
    const propertiesArray = propertiesProxy.$get();

    // Assert that we have a proxy to the properties array and it has the correct length.
    expect(propertiesProxy).toBeDefined();
    expect(Array.isArray(propertiesArray)).toBe(true);
    expect(propertiesArray.length).toBe(3);
    expect(propertiesArray[0]!.itemcatprop_id).toBe('prop-a');
    // --- STEP 3: Test `.$findWith()` on the properties proxy ---
    const propertyProxy = propertiesProxy.$findWith('itemcatprop_id', propertyToFindId);

    // Assert that we found the correct specific property.
    // This is where the original test was failing.
    expect(propertyProxy).toBeDefined();
    const initialProperty = propertyProxy?.$get();

    expect(initialProperty).toEqual({
      itemcatprop_id: 'prop-b',
      name: 'Size',
      value: 10,
    });

    // --- STEP 4: Test the update operation ---
    propertyProxy?.value.$update(99);

    // Assert that the update is reflected when GETTING the value again through the same proxy.
    expect(propertyProxy?.value.$get()).toBe(99); // --- STEP 5: Verify the update in the global state ---
    const finalState = setter.$get();
    const updatedProperty = finalState.itemInstances[0]!.properties.find(
      (p) => p.itemcatprop_id === propertyToFindId,
    );
    expect(updatedProperty?.value).toBe(99);
  });
});
