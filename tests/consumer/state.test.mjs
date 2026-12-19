import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createCogsState } from 'cogsbox-state';

test('renders without tRPC installed', () => {
  const require = createRequire(import.meta.resolve('cogsbox-state'));
  assert.throws(() => require.resolve('@trpc/client'));
  assert.throws(() => require.resolve('@trpc/server'));
  const { useCogsState } = createCogsState({ user: { name: 'Ada' } });
  function User() {
    return createElement('span', null, useCogsState('user').name.$get());
  }
  assert.equal(renderToString(createElement(User)), '<span>Ada</span>');
});
