import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';

import { PluginRunner } from '../../src/PluginRunner';

import {
  userFormSchema,
  createValidatorPlugin,
  createShapeStylePlugin,
} from '../fixtures/validation';
describe('Field validation on blur', () => {
  beforeEach(resetState);

  it('should surface plugin validation errors in formElements.validation on blur', async () => {
    const validatorPlugin = createValidatorPlugin();

    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
        },
      },
      {
        plugins: [validatorPlugin],
        formElements: {
          validation: ({ children, hasErrors, message }) => (
            <div>
              {children}
              {hasErrors && message && (
                <span data-testid="field-validation-message">{message}</span>
              )}
            </div>
          ),
        },
      },
    );

    function TestComponent() {
      const form = useCogsState('userForm', {
        validator: { schema: userFormSchema },
      });

      return (
        <div>
          {form.username.$formElement((params) => (
            <input data-testid="username-input" {...params.$inputProps} />
          ))}
        </div>
      );
    }

    render(
      <PluginRunner>
        <TestComponent />
      </PluginRunner>,
    );

    const input = screen.getByTestId('username-input');
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('field-validation-message')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
    });
  });

  it('should surface plugin validation errors via $showValidationErrors on blur', async () => {
    const validatorPlugin = createValidatorPlugin();

    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
        },
      },
      { plugins: [validatorPlugin] },
    );

    function TestComponent() {
      const form = useCogsState('userForm', {
        validator: { schema: userFormSchema },
      });

      return (
        <div>
          {form.username.$formElement((params) => (
            <>
              <input data-testid="username-input" {...params.$inputProps} />
              {params.$showValidationErrors().map((err, i) => (
                <span key={i} data-testid="username-error">
                  {err}
                </span>
              ))}
            </>
          ))}
        </div>
      );
    }

    render(
      <PluginRunner>
        <TestComponent />
      </PluginRunner>,
    );

    const input = screen.getByTestId('username-input');
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
    });
  });

  it('should surface related field errors for shape-style plugins on blur', async () => {
    const shapePlugin = createShapeStylePlugin();

    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: 'not-an-email',
        },
      },
      {
        plugins: [shapePlugin],
        formElements: {
          validation: ({ children, hasErrors, message }) => (
            <div>
              {children}
              {hasErrors && message && (
                <span data-testid="field-validation-message">{message}</span>
              )}
            </div>
          ),
        },
      },
    );

    function TestComponent() {
      const form = useCogsState('userForm', {
        shapeValidator: {
          schema: userFormSchema,
          fieldToGroup: {
            username: ['credentials'],
            email: ['credentials'],
          },
          groups: {
            credentials: { deps: ['username', 'email'] },
          },
        },
      });

      return (
        <div>
          {form.username.$formElement((params) => (
            <input data-testid="username-input" {...params.$inputProps} />
          ))}
          {form.email.$formElement((params) => (
            <input data-testid="email-input" {...params.$inputProps} />
          ))}
        </div>
      );
    }

    render(
      <PluginRunner>
        <TestComponent />
      </PluginRunner>,
    );

    fireEvent.blur(screen.getByTestId('username-input'));

    await waitFor(() => {
      const messages = screen.getAllByTestId('field-validation-message');
      expect(messages.length).toBeGreaterThanOrEqual(2);
      expect(
        messages.some((el) => el.textContent?.includes('Username must be at least 3 characters')),
      ).toBe(true);
      expect(messages.some((el) => el.textContent?.includes('Invalid email address'))).toBe(true);
    });
  });
});
