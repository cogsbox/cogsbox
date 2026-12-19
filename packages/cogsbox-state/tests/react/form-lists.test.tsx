import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createFormFixture } from '../fixtures/forms';
let useCogsState: ReturnType<typeof createFormFixture>['useCogsState'];
beforeEach(() => {
  resetState();
  useCogsState = createFormFixture().useCogsState;
});
describe('$isolate and $formElement interaction', () => {
  it('should update isolated component when form element changes', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.name.$formElement((params) => (
            <input data-testid="form-input" {...params.$inputProps} />
          ))}
          {state.name.$isolate((nameState) => (
            <div data-testid="isolated-display">Name: {nameState.$get()}</div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('isolated-display')).toHaveTextContent('Name: John');

    const input = screen.getByTestId('form-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Updated' } });

    await waitFor(() => {
      expect(screen.getByTestId('isolated-display')).toHaveTextContent('Name: Updated');
    });
  });

  it('should handle cross-array updates correctly', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.users.$index(0).name.$formElement((params) => (
            <input data-testid="user0-input" {...params.$inputProps} />
          ))}

          {state.users.$index(1).$isolate((user) => (
            <div data-testid="user1-display">User 2: {user.name.$get()}</div>
          ))}

          <button
            data-testid="swap-button"
            onClick={() => {
              const name0 = state.users.$index(0).name.$get();
              const name1 = state.users.$index(1).name.$get();
              state.users.$index(0).name.$update(name1);
              state.users.$index(1).name.$update(name0);
            }}
          >
            Swap Names
          </button>
        </div>
      );
    };

    render(<TestComponent />);

    fireEvent.click(screen.getByTestId('swap-button'));

    await waitFor(() => {
      const input = screen.getByTestId('user0-input') as HTMLInputElement;
      expect(input.value).toBe('Bob');
      expect(screen.getByTestId('user1-display')).toHaveTextContent('User 2: Alice');
    });
  });
  it('should re-render parent when $cutThis is called on a list item', async () => {
    const parentRenderCount = { value: 0 };

    const TestComponent = () => {
      const state = useCogsState('componentTestState');
      parentRenderCount.value++;

      return (
        <div>
          <div data-testid="user-count">{state.users.$get().length}</div>
          <div data-testid="parent-render-count">{parentRenderCount.value}</div>
          {state.users.$list((user, index) => (
            <div key={index} data-testid="user-row">
              <span data-testid={`user-name-${index}`}>{user.name.$get()}</span>
              <button
                data-testid={`delete-user-${index}`}
                onClick={(e) => {
                  e.stopPropagation();
                  user.$cutThis();
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);

    // Verify initial state - should have 3 users (Alice, Bob, Charlie based on existing tests)
    await waitFor(() => {
      expect(screen.getAllByTestId('user-row')).toHaveLength(3);
    });

    expect(screen.getByTestId('user-count')).toHaveTextContent('3');
    expect(screen.getByTestId('user-name-0')).toHaveTextContent('Alice');

    const initialParentRenders = parentRenderCount.value;

    // Delete the first user (Alice)
    fireEvent.click(screen.getByTestId('delete-user-0'));

    // Wait for the parent to re-render and update the list
    await waitFor(() => {
      // The row count should decrease to 2
      expect(screen.getAllByTestId('user-row')).toHaveLength(2);
    });

    // Verify the count updates
    expect(screen.getByTestId('user-count')).toHaveTextContent('2');

    // The first user should now be what was previously the second user (Bob)
    expect(screen.getByTestId('user-name-0')).toHaveTextContent('Bob');

    // Parent component should have re-rendered
    expect(parentRenderCount.value).toBeGreaterThan(initialParentRenders);
  });

  it('should handle $cutThis with filtered lists correctly', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      // Filter to only active users
      const activeUsers = state.users.$filter((u) => u.active);

      return (
        <div>
          <div data-testid="active-count">{activeUsers.$get().length}</div>
          <div data-testid="total-count">{state.users.$get().length}</div>
          {activeUsers.$list((user, index) => (
            <div key={index} data-testid="active-user-row">
              <span data-testid={`active-user-name-${index}`}>{user.name.$get()}</span>
              <button
                data-testid={`delete-active-user-${index}`}
                onClick={(e) => {
                  e.stopPropagation();
                  user.$cutThis();
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);

    // Initial state: Alice (active), Bob (inactive), Charlie (active)
    // So active users should be Alice and Charlie
    await waitFor(() => {
      expect(screen.getAllByTestId('active-user-row')).toHaveLength(2);
    });

    expect(screen.getByTestId('active-count')).toHaveTextContent('2');
    expect(screen.getByTestId('total-count')).toHaveTextContent('3');
    expect(screen.getByTestId('active-user-name-0')).toHaveTextContent('Alice');

    // Delete Alice (first active user)
    fireEvent.click(screen.getByTestId('delete-active-user-0'));

    // Wait for updates
    await waitFor(() => {
      expect(screen.getAllByTestId('active-user-row')).toHaveLength(1);
    });

    // Counts should update
    expect(screen.getByTestId('active-count')).toHaveTextContent('1');
    expect(screen.getByTestId('total-count')).toHaveTextContent('2');

    // Charlie should now be the first (and only) active user
    expect(screen.getByTestId('active-user-name-0')).toHaveTextContent('Charlie');
  });

  it('should handle deeply nested array updates', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.nested.items.$index(0).value.$formElement((params) => (
            <input data-testid="nested-input" type="number" {...params.$inputProps} />
          ))}
          {state.nested.items.$index(0).$isolate((item) => (
            <div data-testid="nested-display">
              {item.label.$get()}: {item.value.$get()}
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('nested-display')).toHaveTextContent('Item A: 10');

    const input = screen.getByTestId('nested-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '15' } });

    await waitFor(() => {
      expect(screen.getByTestId('nested-display')).toHaveTextContent('Item A: 15');
    });
  });

  it('should maintain reactivity after array operations', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          <button
            onClick={() => {
              state.tags.$insert('vue');
            }}
          >
            Add Tag
          </button>

          {state.tags.$isolate((tags) => (
            <div data-testid="tags-count">Count: {tags.$get().length}</div>
          ))}

          {state.tags.$list((tag, index) => (
            <div key={index}>
              {tag.$formElement((params) => (
                <input data-testid={`tag-input-${index}`} {...params.$inputProps} />
              ))}
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('tags-count')).toHaveTextContent('Count: 2');

    fireEvent.click(screen.getByText('Add Tag'));

    await waitFor(() => {
      expect(screen.getByTestId('tags-count')).toHaveTextContent('Count: 3');
      expect(screen.getByTestId('tag-input-2')).toHaveValue('vue');
    });
  });
});
