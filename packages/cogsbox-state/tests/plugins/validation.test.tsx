import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';

import { z } from 'zod';

describe('Validating selected fields', () => {
  beforeEach(resetState);

  it('should pass expected params to $formElement and formElements.validation', async () => {
    const formElementSnapshots: Array<{
      hasErrors: unknown;
      hasWarnings: unknown;
      message: unknown;
      status: unknown;
      severity: unknown;
      allErrorsCount: number;
      data: unknown;
      validationErrors: string[];
    }> = [];

    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
        },
      },
      {
        validation: {
          zodSchemaV4: z.object({
            username: z.string().min(3, 'Username must be at least 3 characters'),
          }),
          onBlur: 'error',
        },
        formElements: {
          validation: ({ children, hasErrors, hasWarnings, message, path }) => {
            return (
              <div
                data-testid="validation-wrapper"
                data-has-errors={String(hasErrors)}
                data-has-warnings={String(hasWarnings)}
                data-message={message ?? ''}
                data-path={path.join('.')}
              >
                {children}
              </div>
            );
          },
        },
      },
    );

    function TestComponent() {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.username.$formElement((params) => {
            formElementSnapshots.push({
              hasErrors: params.hasErrors,
              hasWarnings: params.hasWarnings,
              message: params.message,
              status: params.status,
              severity: params.severity,
              allErrorsCount: params.allErrors.length,
              data: params.getData(),
              validationErrors: params.$showValidationErrors(),
            });

            return <input data-testid="username-input" {...params.$inputProps} />;
          })}
        </div>
      );
    }

    render(<TestComponent />);

    expect(screen.getByTestId('validation-wrapper')).toHaveAttribute('data-has-errors', 'false');
    expect(screen.getByTestId('validation-wrapper')).toHaveAttribute('data-has-warnings', 'false');
    expect(formElementSnapshots.at(-1)).toMatchObject({
      hasErrors: false,
      hasWarnings: false,
      message: '',
      status: 'NOT_VALIDATED',
      severity: undefined,
      allErrorsCount: 0,
      data: '',
      validationErrors: [],
    });

    const input = screen.getByTestId('username-input');
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('validation-wrapper')).toHaveAttribute('data-has-errors', 'true');
      expect(screen.getByTestId('validation-wrapper')).toHaveAttribute(
        'data-message',
        'Username must be at least 3 characters',
      );
    });

    expect(formElementSnapshots.at(-1)).toMatchObject({
      hasErrors: true,
      hasWarnings: false,
      message: 'Username must be at least 3 characters',
      status: 'INVALID',
      severity: 'error',
      allErrorsCount: 1,
      data: 'ab',
      validationErrors: ['Username must be at least 3 characters'],
    });
  });

  it('should return typed validation summaries for selected object fields', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          notes: '',
        },
      },
      {
        validation: {
          zodSchemaV4: z.object({
            username: z.string().min(3, 'Username must be at least 3 characters'),
            email: z.string().email('Invalid email address'),
            notes: z.string(),
          }),
          onBlur: 'error',
        },
      },
    );

    let canLeaveStage = true;

    function TestComponent() {
      const form = useCogsState('userForm');
      const stageValidation = form.$validationErrors(['username', 'email']);
      canLeaveStage = !stageValidation.some((field) => field.hasErrors);
      const usernameValidation = stageValidation.find((field) => field.path.at(-1) === 'username');
      const emailValidation = stageValidation.find((field) => field.path.at(-1) === 'email');

      return (
        <div>
          {form.username.$formElement((params) => (
            <input data-testid="username-input" {...params.$inputProps} />
          ))}
          {form.email.$formElement((params) => (
            <input data-testid="email-input" {...params.$inputProps} />
          ))}
          <span data-testid="stage-can-leave">{String(canLeaveStage)}</span>
          <span data-testid="username-message">{usernameValidation?.message}</span>
          <span data-testid="username-path">{usernameValidation?.path.join('.')}</span>
          <span data-testid="email-message">{emailValidation?.message}</span>
        </div>
      );
    }

    render(<TestComponent />);

    expect(screen.getByTestId('stage-can-leave')).toHaveTextContent('true');

    fireEvent.change(screen.getByTestId('username-input'), {
      target: { value: 'ab' },
    });
    fireEvent.blur(screen.getByTestId('username-input'));

    await waitFor(() => {
      expect(screen.getByTestId('stage-can-leave')).toHaveTextContent('false');
      expect(screen.getByTestId('username-message')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
      expect(screen.getByTestId('username-path')).toHaveTextContent('username');
      expect(screen.getByTestId('email-message')).toHaveTextContent('');
    });
  });

  it('should validate selected child fields with typed $validate args', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          notes: '',
        },
      },
      {
        validation: {
          zodSchemaV4: z.object({
            username: z.string().min(3, 'Username must be at least 3 characters'),
            email: z.string().email('Invalid email address'),
            notes: z.string(),
          }),
          onBlur: 'error',
        },
      },
    );

    function TestComponent() {
      const form = useCogsState('userForm');
      const stageValidation = form.$validationErrors(['username', 'email']);
      const hasStageErrors = stageValidation.some((field) => field.hasErrors);

      return (
        <div>
          {form.username.$formElement((params) => (
            <input data-testid="username-input" {...params.$inputProps} />
          ))}
          {form.email.$formElement((params) => (
            <input data-testid="email-input" {...params.$inputProps} />
          ))}
          <button
            type="button"
            data-testid="validate-stage"
            onClick={() => form.$validate(['username', 'email'])}
          >
            Validate
          </button>
          <span data-testid="has-stage-errors">{String(hasStageErrors)}</span>
          <span data-testid="stage-error-count">
            {String(stageValidation.filter((field) => field.hasErrors).length)}
          </span>
        </div>
      );
    }

    render(<TestComponent />);

    expect(screen.getByTestId('has-stage-errors')).toHaveTextContent('false');

    fireEvent.click(screen.getByTestId('validate-stage'));

    await waitFor(() => {
      expect(screen.getByTestId('has-stage-errors')).toHaveTextContent('true');
      expect(screen.getByTestId('stage-error-count')).toHaveTextContent('2');
    });
  });
});
