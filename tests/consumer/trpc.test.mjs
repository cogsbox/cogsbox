import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrpcValidationLink } from 'cogsbox-state/trpc';
test('loads the optional tRPC adapter from the installed package', () => {
  assert.equal(typeof createTrpcValidationLink({ stateKey: 'profile' }), 'function');
});
