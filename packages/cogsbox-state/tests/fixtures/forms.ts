import { createCogsState } from '../../src/CogsState';

// Test state
export function createFormFixture() {
  return createCogsState({
    componentTestState: {
      name: 'John',
      age: 30,
      settings: {
        theme: 'dark',
        notifications: true,
      },
      tags: ['react', 'typescript'],
      users: [
        { id: 1, name: 'Alice', email: 'alice@test.com', active: true },
        { id: 2, name: 'Bob', email: 'bob@test.com', active: false },
        { id: 3, name: 'Charlie', email: 'charlie@test.com', active: true },
      ],
      nested: {
        items: [
          { value: 10, label: 'Item A' },
          { value: 20, label: 'Item B' },
        ],
      },
    },
    explicitExclusiveState: {
      name: 'John',
      age: 30,
    },
    derivedReactState: {
      name: 'John',
      age: 30,
      email: 'john@test.com',
    },
    derivedSignalState: {
      age: 30,
      itemValue: 10,
    },
  });
}
