import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import {
  getBasicInitialState,
  getInitialState,
  type BasicTestState,
  type AdvancedTestState,
} from '../fixtures/arrays';
const { useCogsState } = createCogsState({
  basicTestState: getBasicInitialState(),
  advancedTestState: getInitialState(),
});
describe('Core Helper Methods & Edge Cases', () => {
  let basicSetter: StateObject<BasicTestState>;
  let advancedSetter: StateObject<AdvancedTestState>;

  beforeEach(() => {
    basicSetter = renderHook(() => useCogsState('basicTestState', { reactiveType: 'none' })).result
      .current;
    advancedSetter = renderHook(() => useCogsState('advancedTestState', { reactiveType: 'none' }))
      .result.current;
    basicSetter.$revertToInitialState();
    advancedSetter.$revertToInitialState();
  });

  it('should update the entire initial state structure with updateInitialState', () => {
    const newInitialState = { ...getBasicInitialState(), counter: 1000 };
    basicSetter.$updateInitialState(newInitialState);
    expect(basicSetter.counter.$get()).toBe(1000);
  });

  it('should update initial state when localStorage is unavailable', () => {
    const originalWindow = globalThis.window;
    vi.stubGlobal('window', {
      ...(originalWindow as any),
      localStorage: undefined,
    });
    vi.stubGlobal('localStorage', undefined);

    try {
      const newInitialState = { ...getBasicInitialState(), counter: 2000 };
      expect(() => basicSetter.$updateInitialState(newInitialState)).not.toThrow();
      expect(basicSetter.counter.$get()).toBe(2000);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should find an object in an array using key-value with findWith', () => {
    // Use the correct API method: findWith
    const bookProxy = advancedSetter.products.$findWith('price', 20);
    expect(bookProxy?.id.$get()).toBe('p6'); // 'Dune'
  });

  it('should prevent adding a duplicate with uniqueInsert', () => {
    const initialLength = basicSetter.tasks.$get().length;
    // Insert a duplicate based on the 'id' field
    basicSetter.tasks.$uniqueInsert({ id: 1, text: 'This is a duplicate' }, ['id']);
    expect(basicSetter.tasks.$get().length).toBe(initialLength); // Should not change
  });

  it('should cut an item by its value from a primitive array with cutByValue', () => {
    basicSetter.items.$cutByValue('b');
    expect(basicSetter.items.$get()).toEqual(['a', 'c']);
  });

  it('should toggle an item in a primitive array with toggleByValue', () => {
    basicSetter.items.$toggleByValue('d'); // Add 'd'
    expect(basicSetter.items.$get()).toContain('d');
    basicSetter.items.$toggleByValue('d'); // Remove 'd'
    expect(basicSetter.items.$get()).not.toContain('d');
  });

  it('should clear a selection with clearSelected', () => {
    advancedSetter.products.$index(2).$setSelected(true);
    expect(advancedSetter.products.$getSelected()?.$get()).toBeDefined();
    advancedSetter.products.$clearSelected();
    expect(advancedSetter.products.$getSelected()).toBeUndefined();
  });

  it('should throw an error when using .toggle() on a non-boolean', () => {
    // Expecting the function call inside to throw an error
    //@ts-ignore
    expect(() => basicSetter.counter.$toggle()).toThrow(
      'toggle() can only be used on boolean values',
    );
  });
});
