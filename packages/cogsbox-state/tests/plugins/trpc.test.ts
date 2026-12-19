import { beforeEach, expect, it } from 'vitest';
import { createTRPCUntypedClient, TRPCClientError } from '@trpc/client';
import { initTRPC } from '@trpc/server';
import { observable } from '@trpc/server/observable';
import { buildShadowNode, getGlobalStore, shadowStateStore } from '../../src/store';
import { createTrpcValidationLink } from '../../src/trpc/index';

const t = initTRPC.create();
const router = t.router({ save: t.procedure.mutation(() => true) });
const key = 'profile';
const store = getGlobalStore.getState();
const validation = () => store.getShadowMetadata(key, ['email'])?.validation?.errors;
beforeEach(() => {
  shadowStateStore.clear();
  shadowStateStore.set(key, buildShadowNode(key, { email: '', addresses: [{ zip: '' }] }));
});
function transport(error: Error, enabled = true) {
  let failed = false;
  return createTRPCUntypedClient<typeof router>({
    links: [
      createTrpcValidationLink<typeof router>({
        stateKey: (path) => (enabled && path === 'save' ? key : undefined),
      }),
      () => () =>
        observable((observer) => {
          if (!failed) {
            failed = true;
            observer.error(Object.assign(new TRPCClientError<typeof router>(error.message), error));
          } else {
            observer.next({ result: { data: true } });
            observer.complete();
          }
        }),
    ],
  });
}

it('preserves client errors and clears only its own warning on success', async () => {
  const clientError = {
    source: 'client' as const,
    message: 'Required',
    severity: 'error' as const,
  };
  store.setShadowMetadata(key, ['email'], {
    validation: { status: 'INVALID', errors: [clientError] },
  });
  const client = transport(
    new Error(JSON.stringify([{ path: ['email'], message: 'Already used' }])),
  );
  await expect(client.mutation('save', {})).rejects.toThrow('Already used');
  expect(validation()).toEqual([
    clientError,
    expect.objectContaining({ message: 'Already used', source: 'api', severity: 'warning' }),
  ]);
  await client.mutation('save', {});
  expect(validation()).toEqual([clientError]);
});

it('routes structured server errors to nested array fields', async () => {
  const err = Object.assign(new Error('Invalid address'), {
    data: { zodError: { fieldErrors: { 'addresses.0.zip': ['Check postcode'] } } },
  });
  await expect(transport(err).mutation('save', {})).rejects.toThrow('Invalid address');
  const id = store.getShadowMetadata(key, ['addresses'])!.arrayKeys![0]!;
  expect(
    store.getShadowMetadata(key, ['addresses', id, 'zip'])?.validation?.errors[0]?.message,
  ).toBe('Check postcode');
});

it.each([
  ['offline', true],
  ['{"missing":"Unknown field"}', true],
  ['{"email":"Other form"}', false],
] as const)('forwards %s without changing this form', async (message, enabled) => {
  await expect(transport(new Error(message), enabled).mutation('save', {})).rejects.toThrow();
  expect(validation()).toBeUndefined();
  expect(store.getShadowNode(key, ['missing'])).toBeUndefined();
});
