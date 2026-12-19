import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { getBasicInitialState, type BasicTestState } from '../fixtures/arrays';
const { useCogsState } = createCogsState({ basicTestState: getBasicInitialState() });
describe('Basic Functionality', () => {
  let setter: StateObject<BasicTestState>;

  beforeEach(() => {
    // Use the new 'basicTestState' key
    setter = renderHook(() => useCogsState('basicTestState', { reactiveType: 'none' })).result
      .current;
    // Ensure state is fresh before each test

    setter.$revertToInitialState();
  });

  it('should get primitive values correctly', () => {
    expect(setter.counter.$get()).toBe(0);
    expect(setter.message.$get()).toBe('hello');
    expect(setter.isToggled.$get()).toBe(false);
  });

  it('should update a single object property without losing sibling properties', () => {
    // Initial state: user has a name and details object
    expect(setter.user.name.$get()).toBe('Alice');
    expect(setter.user.details.$get()).toEqual({ age: 30, isAdmin: false });

    // --- The problematic action ---
    // Update only the 'name' property on the 'user' object.
    // The bug would cause the 'details' property to be wiped out.
    setter.user.$update({
      ...setter.user.$get(), // Get current state
      name: 'Bob', // Update one property
    });

    // --- Assertions ---
    // 1. The name should be updated.
    expect(setter.user.name.$get()).toBe('Bob');

    // 2. (CRUCIAL) The 'details' object, which was a sibling to 'name',
    //    should still exist and have its original value.
    const userDetails = setter.user.details.$get();
    expect(userDetails).toBeDefined();
    expect(userDetails).toEqual({ age: 30, isAdmin: false });

    // 3. Verify that the sub-properties of 'details' are still accessible.
    expect(setter.user.details.age.$get()).toBe(30);
    expect(setter.user.details.isAdmin.$get()).toBe(false);
  });

  it('should update a primitive value with a new value and with a function', () => {
    setter.counter.$update(10);
    expect(setter.counter.$get()).toBe(10);

    setter.counter.$update((c) => c + 5);
    expect(setter.counter.$get()).toBe(15);
  });

  it('should toggle a boolean value', () => {
    expect(setter.isToggled.$get()).toBe(false);
    setter.isToggled.$toggle();
    expect(setter.isToggled.$get()).toBe(true);
    setter.isToggled.$toggle();
    expect(setter.isToggled.$get()).toBe(false);
  });

  it('should access and update deeply nested object properties', () => {
    // Access
    expect(setter.user.name.$get()).toBe('Alice');
    expect(setter.user.details.age.$get()).toBe(30);

    // Update
    setter.user.details.age.$update(31);
    expect(setter.user.details.age.$get()).toBe(31);
    // Ensure other properties are not affected
    expect(setter.user.name.$get()).toBe('Alice');
  });

  it('should update an entire nested object', () => {
    setter.user.details.$update({ age: 40, isAdmin: true });
    expect(setter.user.details.$get()).toEqual({ age: 40, isAdmin: true });
    expect(setter.user.details.age.$get()).toBe(40);
  });

  it('should access an array item using .$index()', () => {
    expect(setter.items.$index(1).$get()).toBe('b');
    expect(setter.tasks.$index(0).text.$get()).toBe('Task 1');
  });

  it('should update an array item value using .$index()', () => {
    setter.items.$index(1).$update('z');
    expect(setter.items.$get()).toEqual(['a', 'z', 'c']);

    setter.tasks.$index(0).text.$update('Do this first');
    expect(setter.tasks.$get()[0]!.text).toBe('Do this first');
  });

  it('should insert an item into an array', () => {
    setter.items.$insert('d');
    expect(setter.items.$get()).toEqual(['a', 'b', 'c', 'd']);
    expect(setter.items.$get().length).toBe(4);
  });

  it('should cut an item from an array using .$cut(index)', () => {
    setter.items.$cut(1); // remove 'b'
    expect(setter.items.$get()).toEqual(['a', 'c']);
    expect(setter.items.$get().length).toBe(2);
  });

  it('should cut the last item from an array using .$cut() with no index', () => {
    setter.items.$cut(); // remove 'c'
    expect(setter.items.$get()).toEqual(['a', 'b']);
    expect(setter.items.$get().length).toBe(2);
  });

  it('should find an item in an array of objects with .$findWith()', () => {
    const taskProxy = setter.tasks.$findWith('id', 2);
    expect(taskProxy?.text.$get()).toBe('Task 2');

    // Update it to be sure we have the right proxy
    taskProxy?.text.$update('Finish this');
    expect(setter.tasks.$get()[1]!.text).toBe('Finish this');
  });

  it('should revert the entire state to its initial value', () => {
    // Make some changes
    setter.counter.$update(99);
    setter.user.name.$update('Charlie');
    setter.items.$insert('x');

    // Verify changes
    expect(setter.counter.$get()).toBe(99);
    expect(setter.user.name.$get()).toBe('Charlie');
    expect(setter.items.$get().length).toBe(4);

    // Revert
    setter.$revertToInitialState();

    // Verify state is back to initial
    expect(setter.counter.$get()).toBe(0);
    expect(setter.user.name.$get()).toBe('Alice');
    expect(setter.items.$get()).toEqual(['a', 'b', 'c']);
    expect(setter.items.$get().length).toBe(3);
  });
});
