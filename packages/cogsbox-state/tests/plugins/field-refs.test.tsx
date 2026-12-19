import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';
import { createPluginContext } from '../../src/plugins';
import { PluginRunner } from '../../src/PluginRunner';
import { getGlobalStore } from '../../src/store';

import z from 'zod';

describe('Reading field elements', () => {
  const initialState = {
    counter: { value: 0 },
  };

  beforeEach(resetState);

  it('should provide setFieldDisabled to directly disable DOM elements via refs', () => {
    let capturedSetFieldDisabled: ((path: string[], disabled: boolean) => void) | null = null;
    let capturedGetFieldElements: ((path: string[]) => HTMLElement[]) | null = null;

    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    const testPlugin = createPlugin('disableTestPlugin').useHook((params) => {
      // Capture the methods for testing
      capturedSetFieldDisabled = params.setFieldDisabled;
      capturedGetFieldElements = params.getFieldElements;
      return {};
    });

    const { useCogsState } = createCogsState(initialState, {
      plugins: [testPlugin],
    });

    renderHook(
      () => {
        return useCogsState('counter', {
          disableTestPlugin: {},
        });
      },
      {
        wrapper: ({ children }) => <PluginRunner>{children}</PluginRunner>,
      },
    );

    // Wait for effects

    // Verify the methods were passed to the hook
    expect(capturedSetFieldDisabled).toBeInstanceOf(Function);
    expect(capturedGetFieldElements).toBeInstanceOf(Function);
  });

  it('should disable DOM element when setFieldDisabled is called with a registered ref', () => {
    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    let setFieldDisabledFn: ((path: string[], disabled: boolean) => void) | null = null;

    const testPlugin = createPlugin('disableTestPlugin').useHook((params) => {
      setFieldDisabledFn = params.setFieldDisabled;
      return {};
    });

    const { useCogsState } = createCogsState(initialState, {
      plugins: [testPlugin],
    });

    renderHook(
      () => {
        return useCogsState('counter', {
          disableTestPlugin: {},
        });
      },
      {
        wrapper: ({ children }) => <PluginRunner>{children}</PluginRunner>,
      },
    );

    // Create a mock input element and manually register it in shadow metadata
    const mockInput = document.createElement('input');
    mockInput.disabled = false;

    const mockRef = { current: mockInput };
    const path = ['value'];
    const stateKey = 'counter';

    // Simulate what FormElementWrapper does - register the ref in clientActivityState
    const { getShadowMetadata, setShadowMetadata } = getGlobalStore.getState();
    const meta = getShadowMetadata(stateKey, path) || {};
    meta.clientActivityState = {
      elements: new Map([
        [
          'test-component-id',
          {
            domRef: mockRef,
            elementType: 'input',
            mountedAt: Date.now(),
          },
        ],
      ]),
    };
    setShadowMetadata(stateKey, path, meta);

    // Now call setFieldDisabled
    act(() => {
      setFieldDisabledFn!(path, true);
    });

    // The mock input should now be disabled
    expect(mockInput.disabled).toBe(true);

    // Re-enable it
    act(() => {
      setFieldDisabledFn!(path, false);
    });

    expect(mockInput.disabled).toBe(false);
  });

  it('should apply pointer-events fallback for non-form elements', () => {
    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    let setFieldDisabledFn: ((path: string[], disabled: boolean) => void) | null = null;

    const testPlugin = createPlugin('disableTestPlugin').useHook((params) => {
      setFieldDisabledFn = params.setFieldDisabled;
      return {};
    });

    const { useCogsState } = createCogsState(initialState, {
      plugins: [testPlugin],
    });

    renderHook(
      () => {
        return useCogsState('counter', {
          disableTestPlugin: {},
        });
      },
      {
        wrapper: ({ children }) => <PluginRunner>{children}</PluginRunner>,
      },
    );

    // Create a div (which doesn't have a native disabled property)
    const mockDiv = document.createElement('div');
    const mockRef = { current: mockDiv };
    const path = ['value'];
    const stateKey = 'counter';

    const { getShadowMetadata, setShadowMetadata } = getGlobalStore.getState();
    const meta = getShadowMetadata(stateKey, path) || {};
    meta.clientActivityState = {
      elements: new Map([
        [
          'test-component-id',
          {
            domRef: mockRef,
            elementType: 'custom',
            mountedAt: Date.now(),
          },
        ],
      ]),
    };
    setShadowMetadata(stateKey, path, meta);

    act(() => {
      setFieldDisabledFn!(path, true);
    });

    // Should use pointer-events fallback
    expect(mockDiv.style.pointerEvents).toBe('none');
    expect(mockDiv.getAttribute('aria-disabled')).toBe('true');

    act(() => {
      setFieldDisabledFn!(path, false);
    });

    expect(mockDiv.style.pointerEvents).toBe('');
    expect(mockDiv.getAttribute('aria-disabled')).toBe('false');
  });
  it('should get all field elements across multiple paths with getAllFieldElements', () => {
    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    let getAllFieldElementsFn: (() => HTMLElement[]) | null = null;

    const testPlugin = createPlugin('getAllElementsTestPlugin').useHook((params) => {
      getAllFieldElementsFn = params.getAllFieldElements;
      return {};
    });

    const { useCogsState } = createCogsState(initialState, {
      plugins: [testPlugin],
    });

    renderHook(
      () => {
        return useCogsState('counter', {
          getAllElementsTestPlugin: {},
        });
      },
      {
        wrapper: ({ children }) => <PluginRunner>{children}</PluginRunner>,
      },
    );

    // Create multiple mock elements at different paths
    const mockInput1 = document.createElement('input');
    const mockInput2 = document.createElement('input');
    const mockDiv = document.createElement('div');

    const stateKey = 'counter';

    const { setShadowMetadata } = getGlobalStore.getState();

    // Register elements at different paths
    setShadowMetadata(stateKey, ['value'], {
      clientActivityState: {
        elements: new Map([
          [
            'comp-1',
            {
              domRef: { current: mockInput1 },
              elementType: 'input',
              mountedAt: Date.now(),
            },
          ],
        ]),
      },
    });

    setShadowMetadata(stateKey, ['other', 'nested'], {
      clientActivityState: {
        elements: new Map([
          [
            'comp-2',
            {
              domRef: { current: mockInput2 },
              elementType: 'input',
              mountedAt: Date.now(),
            },
          ],
          [
            'comp-3',
            {
              domRef: { current: mockDiv },
              elementType: 'div',
              mountedAt: Date.now(),
            },
          ],
        ]),
      },
    });

    // Get all elements
    let allElements: HTMLElement[] = [];
    act(() => {
      allElements = getAllFieldElementsFn!();
    });

    // Should return all 3 elements
    expect(allElements).toHaveLength(3);
    expect(allElements).toContain(mockInput1);
    expect(allElements).toContain(mockInput2);
    expect(allElements).toContain(mockDiv);
  });

  it('should return empty array when no elements are registered', () => {
    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    let getAllFieldElementsFn: (() => HTMLElement[]) | null = null;

    const testPlugin = createPlugin('emptyElementsTestPlugin').useHook((params) => {
      getAllFieldElementsFn = params.getAllFieldElements;
      return {};
    });

    const { useCogsState } = createCogsState(initialState, {
      plugins: [testPlugin],
    });

    renderHook(
      () => {
        return useCogsState('counter', {
          emptyElementsTestPlugin: {},
        });
      },
      {
        wrapper: ({ children }) => <PluginRunner>{children}</PluginRunner>,
      },
    );

    let allElements: HTMLElement[] = [];
    act(() => {
      allElements = getAllFieldElementsFn!();
    });

    expect(allElements).toHaveLength(0);
    expect(allElements).toEqual([]);
  });
});
