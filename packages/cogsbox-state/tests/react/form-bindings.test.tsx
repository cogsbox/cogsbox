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
describe('$formElement method', () => {
  it('should render form element with input props', () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.name.$formElement((params) => (
            <input data-testid="name-input" {...params.$inputProps} />
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('name-input') as HTMLInputElement;
    expect(input.value).toBe('John');
  });

  it('should update state when form input changes', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.name.$formElement((params) => (
            <input data-testid="name-input" {...params.$inputProps} />
          ))}
          {state.name.$isolate((nameState) => (
            <span data-testid="name-display">{nameState.$get()}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('name-input') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'Jane' } });

    await waitFor(() => {
      expect(screen.getByTestId('name-display')).toHaveTextContent('Jane');
    });
  });

  it('should work with number inputs', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.age.$formElement((params) => (
            <input data-testid="age-input" type="number" {...params.$inputProps} />
          ))}
          {state.age.$isolate((ageState) => (
            <span data-testid="age-display">{ageState.$get()}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('age-input') as HTMLInputElement;
    expect(input.value).toBe('30');

    fireEvent.change(input, { target: { value: '25' } });

    await waitFor(() => {
      expect(screen.getByTestId('age-display')).toHaveTextContent('25');
    });
  });

  it('should work with boolean checkbox inputs', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.settings.notifications.$formElement((params) => (
            <input
              data-testid="notifications-checkbox"
              type="checkbox"
              checked={params.$get()}
              onChange={() => params.$toggle()}
            />
          ))}
          {state.settings.notifications.$isolate((notifState) => (
            <span data-testid="notif-display">{notifState.$get() ? 'on' : 'off'}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const checkbox = screen.getByTestId('notifications-checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(screen.getByTestId('notif-display')).toHaveTextContent('off');
    });
  });

  it('should handle debounce time option', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.name.$formElement(
            (params) => (
              <input data-testid="debounced-input" {...params.$inputProps} />
            ),
            { debounceTime: 100 },
          )}
          {state.name.$isolate((nameState) => (
            <span data-testid="display">{nameState.$get()}</span>
          ))}
        </div>
      );
    };

    vi.useFakeTimers();
    render(<TestComponent />);
    const input = screen.getByTestId('debounced-input') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'Quick' } });

    await act(() => vi.advanceTimersByTimeAsync(99));
    expect(screen.getByTestId('display')).toHaveTextContent('John');
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByTestId('display')).toHaveTextContent('Quick');
  });

  it('should work with nested form elements', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.settings.theme.$formElement((params) => (
            <select data-testid="theme-select" {...params.$inputProps}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          ))}
          {state.settings.theme.$isolate((themeState) => (
            <span data-testid="theme-display">{themeState.$get()}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const select = screen.getByTestId('theme-select') as HTMLSelectElement;
    expect(select.value).toBe('dark');

    fireEvent.change(select, { target: { value: 'light' } });

    await waitFor(() => {
      expect(screen.getByTestId('theme-display')).toHaveTextContent('light');
    });
  });

  it('should work with array item form elements', async () => {
    const TestComponent = () => {
      const state = useCogsState('componentTestState');

      return (
        <div>
          {state.users.$index(1).email.$formElement((params) => (
            <input data-testid="email-input" {...params.$inputProps} />
          ))}
          {state.users.$index(1).email.$isolate((emailState) => (
            <span data-testid="email-display">{emailState.$get()}</span>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('email-input') as HTMLInputElement;
    expect(input.value).toBe('bob@test.com');

    fireEvent.change(input, { target: { value: 'robert@test.com' } });

    await waitFor(() => {
      expect(screen.getByTestId('email-display')).toHaveTextContent('robert@test.com');
    });
  });
});
