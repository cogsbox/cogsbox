import { resetState } from '../fixtures/reset';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { createFormFixture } from '../fixtures/forms';
let useCogsState: ReturnType<typeof createFormFixture>['useCogsState'];
beforeEach(() => {
  resetState();
  useCogsState = createFormFixture().useCogsState;
});
describe('$isolate method', () => {
  it('should render isolated component with current state', () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.name.$isolate((nameState) => (
            <span data-testid="isolated-name">{nameState.$get()}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('isolated-name')).toHaveTextContent('John');
  });

  it('should update when isolated state changes', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.age.$isolate((ageState) => (
            <div>
              <span data-testid="isolated-age">{ageState.$get()}</span>
              <button onClick={() => ageState.$update(35)}>Update Age</button>
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('isolated-age')).toHaveTextContent('30');

    fireEvent.click(screen.getByText('Update Age'));
    await waitFor(() => {
      expect(screen.getByTestId('isolated-age')).toHaveTextContent('35');
    });
  });

  it('should work with nested objects in isolate', () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.settings.$isolate((settings) => (
            <div data-testid="isolated-settings">
              Theme: {settings.theme.$get()}, Notifications:{' '}
              {settings.notifications.$get() ? 'on' : 'off'}
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('isolated-settings')).toHaveTextContent(
      'Theme: dark, Notifications: on',
    );
  });

  it('should work with arrays in isolate', () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.tags.$isolate((tags) => (
            <div data-testid="isolated-tags">Tags: {tags.$get().join(', ')}</div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('isolated-tags')).toHaveTextContent('Tags: react, typescript');
  });

  it('should isolate array items and allow updates', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.users.$index(0).$isolate((user) => (
            <div>
              <span data-testid="user-name">{user.name.$get()}</span>
              <button onClick={() => user.name.$update('Updated Alice')}>Update Name</button>
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('user-name')).toHaveTextContent('Alice');

    fireEvent.click(screen.getByText('Update Name'));

    await waitFor(() => {
      expect(screen.getByTestId('user-name')).toHaveTextContent('Updated Alice');
    });
  });
});

describe('$isolate with explicit dependencies (Overload)', () => {
  it('should only re-render when specified dependencies change, ignoring unrelated siblings', async () => {
    const renderMonitor = vi.fn();

    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.$isolate([state.name], (proxy) => {
            renderMonitor();
            return <span data-testid="iso-name-explicit">{proxy.name.$get()}</span>;
          })}

          <button data-testid="btn-update-name" onClick={() => state.name.$update('Updated Name')}>
            Update Name
          </button>

          <button
            data-testid="btn-update-email"
            onClick={() => state.users.$index(0).email.$update('new@test.com')}
          >
            Update Email
          </button>
        </div>
      );
    };

    render(<TestComponent />);

    await act(async () => {});

    renderMonitor.mockClear();

    // --- PHASE 1: Update Unrelated Sibling (Email) ---
    await act(async () => {
      fireEvent.click(screen.getByTestId('btn-update-email'));
    });

    // ASSERT: Monitor should NOT have been called because we only subscribed to [name]
    expect(renderMonitor).not.toHaveBeenCalled();

    // --- PHASE 2: Update Dependency (Name) ---
    await act(async () => {
      fireEvent.click(screen.getByTestId('btn-update-name'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('iso-name-explicit')).toHaveTextContent('Updated Name');
    });

    // ASSERT: Monitor SHOULD have been called
    expect(renderMonitor).toHaveBeenCalled();
  });

  it('should treat explicit dependencies as exclusive', async () => {
    const renderMonitor = vi.fn();

    const TestComponent = () => {
      const state = useCogsState('explicitExclusiveState');

      return (
        <div>
          {state.$isolate([state.name], (proxy) => {
            renderMonitor();
            return (
              <span data-testid="exclusive-derived">
                {proxy.name.$get()}:{proxy.age.$get()}
              </span>
            );
          })}
          <button onClick={() => state.age.$update(31)}>Update age</button>
          <button onClick={() => state.name.$update('Jane')}>Update name</button>
        </div>
      );
    };

    render(<TestComponent />);
    await act(async () => {});
    renderMonitor.mockClear();

    fireEvent.click(screen.getByText('Update age'));
    await act(async () => {});

    expect(renderMonitor).not.toHaveBeenCalled();
    expect(screen.getByTestId('exclusive-derived')).toHaveTextContent('John:30');

    fireEvent.click(screen.getByText('Update name'));
    await waitFor(() => {
      expect(screen.getByTestId('exclusive-derived')).toHaveTextContent('Jane:31');
    });
    expect(renderMonitor).toHaveBeenCalled();
  });
});
