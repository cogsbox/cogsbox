import { getGlobalStore } from '../../src/store';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';
import { z } from 'zod';

// Zod schema
const userFormSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  age: z.number().min(18, 'Must be at least 18 years old'),
  bio: z.string().max(100, 'Bio must be 100 characters or less'),
});

describe('Zod Validation with Error/Warning Types', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should show error severity on blur when configured', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 16,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: 'error', // Show as errors on blur
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.username.$formElement((params) => (
            <>
              <input data-testid="username-input" {...params.$inputProps} placeholder="Username" />
              {params.$showValidationErrors().map((err, i) => (
                <span key={i} data-testid="username-error">
                  {err}
                </span>
              ))}
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');

    // Type invalid username
    fireEvent.change(input, { target: { value: 'ab' } });

    // Blur to trigger validation
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
    });
  });

  it('should show warning severity on blur when configured', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: 'warning', // Show as warnings on blur
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');
      return form.email.$formElement(({ $inputProps }) => (
        <input aria-label="Email" {...$inputProps} />
      ));
    };
    render(<TestComponent />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.change(input, { target: { value: 'notanemail' } });
    fireEvent.blur(input);
    await waitFor(() =>
      expect(
        getGlobalStore.getState().getShadowMetadata('userForm', ['email'])?.validation?.errors[0],
      ).toMatchObject({ severity: 'warning', message: 'Invalid email address' }),
    );
    expect(input).toHaveValue('notanemail');
  });

  it('should show error severity on change when configured', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onChange: 'error', // Show as errors while typing
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.username.$formElement((params) => (
            <>
              <input data-testid="username-input" {...params.$inputProps} />
              {params.$showValidationErrors().map((err, i) => (
                <span key={i} data-testid="username-error-realtime">
                  {err}
                </span>
              ))}
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');

    // Type invalid username - should show error immediately
    fireEvent.change(input, { target: { value: 'a' } });

    await waitFor(
      () => {
        expect(screen.getByTestId('username-error-realtime')).toHaveTextContent(
          'Username must be at least 3 characters',
        );
      },
      { timeout: 500 },
    );
  });

  it('should show warning severity on change when configured', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onChange: 'warning', // Show as warnings while typing
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.bio.$formElement((params) => (
            <>
              <textarea data-testid="bio-input" {...params.$inputProps} />
              {/* With warning severity, $showValidationErrors might not return anything
                  since it filters for errors only */}
              <span data-testid="bio-value">{params.$get()}</span>
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('bio-input');

    // Type text that exceeds limit
    const longText = 'a'.repeat(101);
    fireEvent.change(input, { target: { value: longText } });

    await waitFor(
      () => {
        expect(
          getGlobalStore.getState().getShadowMetadata('userForm', ['bio'])?.validation?.errors[0]
            ?.severity,
        ).toBe('warning');
        expect(screen.getByTestId('bio-value')).toHaveTextContent(longText);
      },
      { timeout: 500 },
    );
  });

  it('should use both onChange and onBlur with different severities', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onChange: 'warning', // Warnings while typing
          onBlur: 'error', // Errors on blur
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');
      const [blurred, setBlurred] = React.useState(false);

      return (
        <div>
          {form.age.$formElement((params) => (
            <>
              <input
                type="number"
                data-testid="age-input"
                {...params.$inputProps}
                onBlur={(e) => {
                  params.$inputProps.onBlur?.(e);
                  setBlurred(true);
                }}
              />
              {params.$showValidationErrors().map((err, i) => (
                <span key={i} data-testid="age-error">
                  {err}
                </span>
              ))}
              <span data-testid="blur-status">{blurred ? 'blurred' : 'focused'}</span>
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('age-input');

    // Type invalid age - with warning severity, might not show in $showValidationErrors
    fireEvent.change(input, { target: { value: '15' } });

    await waitFor(
      () => {
        // Value should update even with warning
        expect(input).toHaveValue(15);
      },
      { timeout: 500 },
    );

    // Blur - should change to error and show in $showValidationErrors
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('age-error')).toHaveTextContent('Must be at least 18 years old');
    });
  });

  it('should not validate if validation options are not set', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 16,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: undefined,
          onChange: undefined,
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.username.$formElement((params) => {
            return (
              <>
                <input data-testid="username-input" {...params.$inputProps} />
                {params.$showValidationErrors().map((err, i) => (
                  <span key={i} data-testid="username-error">
                    {err}
                  </span>
                ))}
              </>
            );
          })}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');

    // Type invalid value
    fireEvent.change(input, { target: { value: 'a' } });

    // Blur
    fireEvent.blur(input);

    expect(
      getGlobalStore.getState().getShadowMetadata('userForm', ['username'])?.validation?.errors ??
        [],
    ).toEqual([]);

    expect(screen.queryByTestId('username-error')).not.toBeInTheDocument();
  });

  it('should clear validation on valid input', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: 'ab', // Start with invalid
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: 'error',
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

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
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');

    // Blur to show error
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toBeInTheDocument();
    });

    // Fix the value
    fireEvent.change(input, { target: { value: 'validusername' } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.queryByTestId('username-error')).not.toBeInTheDocument();
    });
  });

  it('should validate multiple fields independently', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: 'error',
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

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
          {form.email.$formElement((params) => (
            <>
              <input data-testid="email-input" {...params.$inputProps} />
              {params.$showValidationErrors().map((err, i) => (
                <span key={i} data-testid="email-error">
                  {err}
                </span>
              ))}
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);

    // Invalid username
    const usernameInput = screen.getByTestId('username-input');
    fireEvent.change(usernameInput, { target: { value: 'ab' } });
    fireEvent.blur(usernameInput);

    // Invalid email
    const emailInput = screen.getByTestId('email-input');
    fireEvent.change(emailInput, { target: { value: 'notanemail' } });
    fireEvent.blur(emailInput);

    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
      expect(screen.getByTestId('email-error')).toHaveTextContent('Invalid email address');
    });
  });
  it('should validate programmatically using $validate() and update UI', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '', // Invalid: min(3)
          email: 'valid@test.com',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onChange: undefined,
          onBlur: undefined,
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');
      const [submissionStatus, setSubmissionStatus] = React.useState('idle');
      const [validationErrors, setValidationErrors] = React.useState<string[]>([]);

      const handleManualValidate = () => {
        const result = form.$validate();

        if (result.success) {
          setSubmissionStatus('success');
          setValidationErrors([]);
        } else {
          setSubmissionStatus('failed');
          // Zod v4 uses 'issues', Zod v3 uses 'errors'
          const issues = result.error?.issues || result.error?.errors || [];
          const errors = issues.map((e: any) => e.message);

          setValidationErrors(errors);
        }
      };

      return (
        <div>
          <input
            data-testid="username-input"
            value={form.username.$get()}
            onChange={(e) => form.username.$update(e.target.value)}
          />
          {validationErrors.map((err, i) => (
            <span key={i} data-testid="username-error">
              {err}
            </span>
          ))}

          <button data-testid="validate-btn" onClick={handleManualValidate}>
            Validate
          </button>
          <span data-testid="submission-status">{submissionStatus}</span>
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');
    const validateBtn = screen.getByTestId('validate-btn');

    // 1. Check Initial State
    expect(screen.queryByTestId('username-error')).not.toBeInTheDocument();

    // 2. Trigger Validation (Should Fail)
    fireEvent.click(validateBtn);

    // Expect: UI shows error
    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
      expect(screen.getByTestId('submission-status')).toHaveTextContent('failed');
    });

    // 3. Fix the data
    fireEvent.change(input, { target: { value: 'ValidName' } });

    // 4. Validate again
    fireEvent.click(validateBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('username-error')).not.toBeInTheDocument();
      expect(screen.getByTestId('submission-status')).toHaveTextContent('success');
    });
  });
  it('should manually clear validation errors using $clearValidation() and update the UI', async () => {
    const { useCogsState } = createCogsState(
      {
        userForm: {
          username: '',
          email: '',
          age: 20,
          bio: '',
        },
      },
      {
        validation: {
          zodSchemaV4: userFormSchema,
          onBlur: 'error',
        },
      },
    );

    const TestComponent = () => {
      const form = useCogsState('userForm');

      return (
        <div>
          {form.username.$formElement((params) => (
            <>
              <input data-testid="username-input" {...params.$inputProps} />
              {/* Only render the error span if there are errors */}
              {params.$showValidationErrors().length > 0 && (
                <span data-testid="username-error">{params.$showValidationErrors()[0]}</span>
              )}

              <button
                data-testid="clear-btn"
                onClick={() => {
                  // Call the renamed method to clear errors for this specific field
                  form.username.$clearValidation();
                }}
              >
                Clear Errors
              </button>
            </>
          ))}
        </div>
      );
    };

    render(<TestComponent />);
    const input = screen.getByTestId('username-input');
    const clearBtn = screen.getByTestId('clear-btn');

    // 1. Trigger an error (Username too short)
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.blur(input);

    // Verify error is visible
    await waitFor(() => {
      expect(screen.getByTestId('username-error')).toHaveTextContent(
        'Username must be at least 3 characters',
      );
    });

    // 2. Click button to clear validation
    fireEvent.click(clearBtn);

    // 3. Verify error is removed from the UI immediately
    await waitFor(() => {
      expect(screen.queryByTestId('username-error')).not.toBeInTheDocument();
    });
  });
  it('should clear validation on isolated child elements when $clearValidation is called on the root', async () => {
    // 1. Setup State & Schema
    const { useCogsState } = createCogsState(
      {
        form: {
          name: '',
          surname: '',
          email: '',
        },
      },
      {
        validation: {
          zodSchemaV4: z.object({
            name: z.string().min(1, 'Name required'),
            surname: z.string().min(1, 'Surname required'),
            email: z.string().email('Invalid email'),
          }),
          onBlur: 'error', // Trigger errors easily on blur
        },
      },
    );

    // 2. Component mimicking your exact structure
    const TestForm = () => {
      const form = useCogsState('form');
      const [, setForceRender] = React.useState({}); // Mimics your setTe({})

      const handleReset = () => {
        // Call clear on the ROOT object
        form.$clearValidation();

        // Force parent re-render (mimics your setTe)
        setForceRender({});
      };

      const handleSubmit = (e: any) => {
        e.preventDefault();
        form.$validate();
      };

      return (
        <form onSubmit={handleSubmit}>
          {/* Child 1: Name (Isolated) */}
          {form.name.$formElement((params) => (
            <div data-testid="group-name">
              <input data-testid="input-name" {...params.$inputProps} />
              {params.$showValidationErrors().map((err) => (
                <span key={err} data-testid="error-name">
                  {err}
                </span>
              ))}
            </div>
          ))}

          {/* Child 2: Surname (Isolated) */}
          {form.surname.$formElement((params) => (
            <div data-testid="group-surname">
              <input data-testid="input-surname" {...params.$inputProps} />
              {params.$showValidationErrors().map((err) => (
                <span key={err} data-testid="error-surname">
                  {err}
                </span>
              ))}
            </div>
          ))}

          <button type="button" onClick={handleReset} data-testid="btn-reset">
            Reset
          </button>
          <button type="submit" data-testid="btn-submit">
            Submit
          </button>
        </form>
      );
    };

    render(<TestForm />);

    expect(screen.getByTestId('input-name')).toHaveValue('');
    expect(screen.getByTestId('input-surname')).toHaveValue('');
    const btnSubmit = screen.getByTestId('btn-submit');
    const btnReset = screen.getByTestId('btn-reset');

    // 3. Trigger Validation Errors
    // We click submit to validate the whole form at once (or blur inputs)
    fireEvent.click(btnSubmit);

    // 4. Verify errors exist initially
    await waitFor(() => {
      expect(screen.getByTestId('error-name')).toHaveTextContent('Name required');
      expect(screen.getByTestId('error-surname')).toHaveTextContent('Surname required');
    });

    // 5. Click Reset
    // This calls form.$clearValidation() (Root) + setTe({}) (Parent Render)
    fireEvent.click(btnReset);

    // 6. Verify errors are GONE from the children
    // If the store logic is wrong, the isolated children won't know
    // their specific paths (form.name) were cleared by the root call.
    await waitFor(() => {
      expect(screen.queryByTestId('error-name')).not.toBeInTheDocument();
      expect(screen.queryByTestId('error-surname')).not.toBeInTheDocument();
    });
  });
});
