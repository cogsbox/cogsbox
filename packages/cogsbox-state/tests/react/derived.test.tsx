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
describe('derived values', () => {
  it('should track every reactive read made by $derive', async () => {
    const renderMonitor = vi.fn();

    const TestComponent = () => {
      const state = useCogsState('derivedReactState');
      renderMonitor();
      const label = state.$derive((current) => `${current.name.$get()}:${current.age.$get()}`);

      return (
        <div>
          <span data-testid="react-derived">{label}</span>
          <button onClick={() => state.email.$update('changed@test.com')}>Update unrelated</button>
          <button onClick={() => state.age.$update(32)}>Update dependency</button>
        </div>
      );
    };

    render(<TestComponent />);
    await act(async () => {});
    renderMonitor.mockClear();

    fireEvent.click(screen.getByText('Update unrelated'));
    await act(async () => {});
    expect(renderMonitor).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Update dependency'));
    await waitFor(() => {
      expect(screen.getByTestId('react-derived')).toHaveTextContent('John:32');
    });
    expect(renderMonitor).toHaveBeenCalled();
  });

  it('should update a signal derived from multiple paths', async () => {
    const TestComponent = () => {
      const state = useCogsState('derivedSignalState', {
        reactiveType: 'none',
      });

      return (
        <div>
          <span data-testid="signal-derived">
            {state.$$derive([state.age, state.itemValue], ([age, itemValue]) => age + itemValue)}
          </span>
          <button onClick={() => state.age.$update(40)}>Update signal age</button>
          <button onClick={() => state.itemValue.$update(15)}>Update signal item</button>
        </div>
      );
    };

    render(<TestComponent />);
    await waitFor(() => {
      expect(screen.getByTestId('signal-derived')).toHaveTextContent('40');
    });

    fireEvent.click(screen.getByText('Update signal age'));
    await waitFor(() => {
      expect(screen.getByTestId('signal-derived')).toHaveTextContent('50');
    });

    fireEvent.click(screen.getByText('Update signal item'));
    await waitFor(() => {
      expect(screen.getByTestId('signal-derived')).toHaveTextContent('55');
    });
  });
});
