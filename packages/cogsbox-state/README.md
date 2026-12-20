# Cogsbox State

> **🚨 DANGER: DO NOT USE - UNSTABLE & EXPERIMENTAL 🚨**
>
> This library is in early development and constantly changing.
>
> **DO NOT USE IN ANY PROJECT YET - ONLY FOR TESTING AND PROVIDING FEEDBACK.**

## What is Cogsbox State?

Cogsbox State is a React state management library that creates a **nested state builder** - a type-safe proxy that mimics your initial state structure. Every property in your state becomes a powerful state object with built-in methods for updates, arrays, forms, and more.

**Key Philosophy**: Instead of complex useState drilling and manual mapping, you directly access nested properties and use built-in methods.

## Optional tRPC validation

Install `@trpc/client` and `@trpc/server` version 11 when using this adapter. Import the link from `cogsbox-state/trpc`. The core entry point no longer exports `useCogsTrpcValidationLink`. The older factory is available on the subpath.

```ts
import { createTrpcValidationLink } from 'cogsbox-state/trpc';

const validationLink = createTrpcValidationLink<AppRouter>({
  stateKey: (procedure) => procedure === 'profile.save' ? 'profile' : undefined,
  severity: 'warning',
});
```

Place `validationLink` before the transport link in your tRPC client. It maps field issues to existing State paths and forwards errors to the caller. A successful response clears messages for that procedure. Without a mapping, the full procedure name is the state key.

## Getting Started

### Basic Setup

```typescript
import { createCogsState } from 'cogsbox-state';

type Todo = {
  id: number;
  text: string;
  done: boolean;
}

type AppState = {
  user: {
    name: string;
    stats: {
      counter: number;
      lastUpdated: number | null; // Be specific with types
    },
    age: number;
    online: boolean;
  };
  todos: Todo[]; // Use the interface here
  settings: {
    darkMode: boolean;
    notifications: boolean;
  }
}
// 1. Define your initial state structure
const initialState: AppState = {
  user: {
    name: "John",
    stats: {
      counter: 0,
      lastUpdated: null
    },
    age: 30,
    online:false
  },
  todos: [],
  settings: {
    darkMode: false,
    notifications: true
  }
};

// 2. Create your state manager
const { useCogsState } = createCogsState(initialState);

// 3. Use in components - access specific state slices by their keys
function UserComponent() {
  const user = useCogsState('user'); // Access the 'user' slice

  return (
    <div>
      <p>Name: {user.name.$get()}</p>
      <p>Counter: {user.stats.counter.$get()}</p>
      <button onClick={() => user.stats.counter.$update(prev => prev + 1)}>
        Increment Counter
      </button>
    </div>
  );
}

function TodoComponent() {
  const todos = useCogsState('todos'); // Access the 'todos' slice

  return (
    <div>
      <p>Todo count: {todos.$get().length}</p>
      <button onClick={() => todos.$insert({ id: Date.now(), text: 'New todo', done: false })}>
        Add Todo
      </button>
    </div>
  );
}
```

## Core Concepts

### State Access Patterns

Every state property gets these core methods:

#### Primitives (strings, numbers, booleans)

- `.$get()` - read values reactively
- `.$derive()` - calculate a React value and track every `.$get()` it reads
- `.$update()` - set values
- `.$toggle()` - flip booleans
- `.$$get()` - render a value as a DOM signal without re-rendering the component
- `.$$derive()` - render a computed DOM signal

#### Objects

- All primitive methods plus access to nested properties
- `.$update()` can do partial updates

#### Arrays

- All core methods plus array-specific operations
- Built-in selection tracking and metadata

### Reading State

```typescript
const user = useCogsState('user');
const todos = useCogsState('todos');
const settings = useCogsState('settings');

// Reactive reads (triggers re-renders)
const userName = user.name.$get();
const allTodos = todos.$get();
const isDarkMode = settings.darkMode.$get();

// Access nested properties
const counterValue = user.stats.counter.$get();
const firstTodo = todos.$index(0)?.$get();

// A React-derived value automatically tracks both paths
const fullName = user.$derive(
  (current) => `${current.firstName.$get()} ${current.lastName.$get()}`
);

// Signals are rendered directly in JSX without re-rendering this component
return (
  <>
    <span>{user.name.$$get()}</span>
    <span>{todos.$$derive((items) => items.length)}</span>
  </>
);
```

For a signal derived from multiple paths, pass the paths followed by a selector:

```tsx
<span>
  {order.$$derive(
    [order.price, order.quantity],
    ([price, quantity]) => price * quantity
  )}
</span>
```

Signal selectors are serialized, so they must be self-contained and must not
capture variables from the surrounding component.

### Updating State

```typescript
const user = useCogsState('user');
const settings = useCogsState('settings');
const todos = useCogsState('todos');

// Direct updates
user.name.$update('Jane');
settings.darkMode.$toggle();

// Functional updates
user.stats.counter.$update((prev) => prev + 1);

// Object updates
user.$update((prev) => ({ ...prev, name: 'Jane', age: 30 }));

// Deep nested updates
todos.$index(0).text.$update('Updated todo text');
```

## Working with Arrays

Arrays are first-class citizens with powerful built-in operations:

### Basic Array Operations

```typescript
const todos = useCogsState('todos');

// Add items
todos.$insert({ id: 'uuid', text: 'New todo', done: false });
todos.$insert(({ uuid }) => ({
  id: uuid,
  text: 'Auto-generated ID',
  done: false,
}));

// Remove items
todos.$cut(2); // Remove at index 2
todos.$cutSelected(); // Remove currently selected item

// Access items
const firstTodo = todos.$index(0);
const lastTodo = todos.$last();
```

### Array Iteration and Rendering

#### `$map()` - Enhanced Array Mapping

```typescript
const todos = useCogsState('todos');

// Returns transformed array, each item is a full state object
const todoElements = todos.$map((todoState, index, arrayState) => (
  <TodoItem
    key={todoState.id.$get()}
    todo={todoState}
    onToggle={() => todoState.done.$toggle()}
    onDelete={() => arrayState.$cut(index)}
  />
));
```

#### `$list()` - JSX List Rendering

```typescript
const todos = useCogsState('todos');

// Renders directly in place with automatic key management
{todos.$list((todoState, index, arrayState) => (
  <div key={todoState.id.$get()}>
    <span>{todoState.text.$get()}</span>
    <button onClick={() => todoState.done.$toggle()}>Toggle</button>
    <button onClick={() => arrayState.$cut(index)}>Delete</button>
  </div>
))}
```

### Advanced Array Methods

#### Filtering and Sorting

```typescript
const todos = useCogsState('todos');

// Filter items (returns new state object with filtered view)
const completedTodos = todos.$filter((todo) => todo.done);
const incompleteTodos = todos.$filter((todo) => !todo.done);

// Sort items (returns new state object with sorted view)
const sortedTodos = todos.$sort((a, b) => a.text.localeCompare(b.text));

// Chain operations
const sortedCompletedTodos = todos
  .$filter((todo) => todo.done)
  .$sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
```

#### Finding and Searching

```typescript
const todos = useCogsState('todos');

// Find by property value
const todoById = todos.$findWith('id', 'some-id');
if (todoById) {
  todoById.text.$update('Updated text');
}

// Find with custom function
const firstIncompleteTodo = todos.$find((todo) => !todo.done);
```

#### Unique Operations

```typescript
const todos = useCogsState('todos');

// Insert only if unique (prevents duplicates)
todos.$uniqueInsert(
  { id: 'new-id', text: 'New todo', done: false },
  ['id'], // Fields to check for uniqueness
  (existingItem) => {
    // Optional: callback if match found
    return { ...existingItem, text: 'Updated existing' };
  }
);
```

#### Selection Management

```typescript
const todos = useCogsState('todos');

// Built-in selection tracking
const selectedTodo = todos.$getSelected();
const selectedIndex = todos.$getSelectedIndex();

// Set selection on individual items
todos.$index(0).$setSelected(true);
todos.$index(0).$toggleSelected();

// Clear all selections
todos.$clearSelected();

// Check if item is selected
const isSelected = todos.$index(0).$isSelected;
```

## Plugin Chain Methods

Chain one call per target, such as `.array({ count })` or `.object({ save })`.
Put all handlers for the same target in that call. A method named `count` is
called as `$count()`. State supplies the first argument, a scoped
`ChainMethodContext`. The remaining arguments and the return type form the
public method signature.

```ts
import { createCogsState, createPluginContext, type MethodPath } from 'cogsbox-state';

const assets = {
  users: [{ profile: { image: 'avatar.png' } }],
  gallery: ['cover.png', 'banner.png'],
};

const { createPlugin } = createPluginContext();
const media = createPlugin('media')
  .root({ snapshot: ctx => ctx.$get() })
  .array({ count: ({ state }) => state.$get().length })
  .string({ trim: ctx => ctx.$update(ctx.$get().trim()) })
  .at((s: MethodPath<typeof assets>) => s.users.$.profile.image, {
    rename: (ctx, name: string) => ctx.state.$update(name),
  });

const { useCogsState } = createCogsState({ assets }, { plugins: [media] });

// Inside a component
const files = useCogsState('assets');
files.gallery.$filter(name => name.endsWith('.png')).$count();
files.users.$index(0).profile.image.$rename('new.png');
```

### Choosing a target

- `.root()` applies to the state slice returned by `useCogsState(key)`.
- `.array()`, `.object()`, `.string()`, `.number()` and `.boolean()` match their respective
  values. Objects exclude arrays and null.
- `.primitive()` includes strings, numbers, booleans, null and undefined.
- `.field()` applies to any node, including the root.
- `.at(selector, methods)` matches a path relative to a slice. Each `$`
  matches one array item or object key. Chain multiple calls to add paths.

State reserves built-in names such as `update` and `filter`. Plugins are
searched in registration order. Within one plugin, the last matching `.at()` definition for a name wins, followed
by `root`, the specific type, `primitive`, then `field`.

### Typing handlers and selectors

Use `MethodContext<Row[]>` for a method requiring a particular row shape.
TypeScript only offers that method on compatible arrays. The annotation
doesn't validate rows at runtime.

```ts
import type { MethodContext } from 'cogsbox-state';

type Row = { active: boolean };
const directory = createPlugin('directory').array({
  count: ctx => ctx.$get().length,
  activeCount: ({ state }: MethodContext<Row[]>) =>
    state.$filter(row => row.active).$get().length,
});
```

`ctx.state` is the exact proxy the caller used, including any filters and
sorting. Use `ctx.options`, `ctx.hookData`, and the metadata helpers directly
on the same context.

When a plugin declares slices with `.initialState()`, selectors can use keys
from any of those slices. If the same path contains different value types, pass
the target as the second argument to narrow the handler at compile time and
check it at runtime.

```ts
const lists = createPlugin('lists')
  .initialState(() => ({
    inbox: { items: ['One'] },
    summary: { items: 1 },
  }))
  .at(s => s.items, 'array', {
    firstItem: ctx => ctx.$get()[0],
  });
// Only inbox.items has $firstItem().
```

For a standalone plugin, type the selector with `MethodPath` and just the
branch the plugin needs. TypeScript uses that branch to check the selector and
keeps the method off unrelated paths. The callback records property accesses
at runtime, so the application doesn't need to supply sample data.

```ts
type Queue = { instances: Record<string, { status: string }> };
const jobs = createPlugin('jobs')
  .at((s: MethodPath<Queue>) => s.instances.$, 'object', {
    isReady: ctx => ctx.state.status.$get() === 'ready',
  });
```

`ctx.$update` accepts a value or an updater for the handler's value type.
For a type-specific target, it checks the replacement's kind before writing,
including the result of an updater. This check does not validate individual
row fields. `root`, `field` and a path without a target accept any value kind
at runtime.

<!-- ### Virtualization for Large Lists

For performance with large datasets:

```typescript
function MessageList() {
  const messages = useCogsState('messages', { reactiveType: 'none' });

  const { virtualState, virtualizerProps, scrollToBottom } =
    messages.useVirtualView({
      itemHeight: 65,        // Height per item
      overscan: 10,         // Items to render outside viewport
      stickToBottom: true,  // Auto-scroll to bottom
      scrollStickTolerance: 75 // Distance tolerance for bottom detection
    });

  return (
    <div {...virtualizerProps.outer} className="h-96 overflow-auto">
      <div style={virtualizerProps.inner.style}>
        <div style={virtualizerProps.list.style}>
          {virtualState.list((messageState, index) => (
            <MessageItem key={messageState.id.$get()} message={messageState} />
          ))}
        </div>
      </div>
    </div>
  );
}
``` -->

## Reactivity Control

Cogsbox tracks reactive reads by path. The component using the state only
re-renders when a path read through `.$get()` changes.

### Automatic Reactivity (Default)

```typescript
// Re-renders when any accessed state changes
const user = useCogsState('user');
// or explicitly:
const user = useCogsState('user', { reactiveType: 'component' });
```

Calculated values use the same automatic tracking:

```tsx
const summary = user.$derive(
  (current) => `${current.name.$get()}: ${current.stats.counter.$get()}`
);
```

### Isolated Rendering

Use `$isolate` when only a small part of the UI should update. Without an
explicit list, reads inside the isolated render are tracked automatically:

```tsx
return (
  <section>
    {user.$isolate((current) => <span>{current.name.$get()}</span>)}
  </section>
);
```

An explicit dependency list is exclusive. Only those paths trigger the
isolated render, even if it reads other paths:

```tsx
return (
  <section>
    {user.$isolate([user.name, user.online], (current) => (
      <span>
        {current.name.$get()} is{' '}
        {current.online.$get() ? 'online' : 'offline'}
      </span>
    ))}
  </section>
);
```

### Disabling Hook-Component Reactivity

```tsx
const todos = useCogsState('todos', { reactiveType: 'none' });

return <span>{todos.$$derive((items) => items.length)}</span>;
```

`none` disables reactive path registration for the component calling
`useCogsState`. Library-owned child boundaries such as lists, isolated renders,
and form elements retain their own subscriptions so they can continue updating.

### Migration from Earlier Reactivity Options

The former `deps` and `all` modes, reactivity-mode arrays, `reactiveDeps`, and
the hook-level `dependencies` option have been removed. Use automatic `.$get()`
tracking or `.$derive()` for React values, `$isolate([...])` for an explicit UI
boundary, and `.$$derive([...], selector)` for a multi-path signal. State
reinitialization should be explicit through the state initialization methods,
not coupled to a React dependency array.

## Form Management

Cogsbox excels at form handling with automatic debouncing and validation:

### Basic Form Elements

```typescript
import { createCogsState } from 'cogsbox-state';
import { z } from 'zod';

// 1. Define the validation schema. This is your single source of truth.
const userSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  age: z.number().min(18, "Must be 18+")
});

// 2. Best Practice: Infer the TypeScript type directly from the schema.
type UserFormData = z.infer<typeof userSchema>;

// 3. Define the initial state for the form using the inferred type.
const initialUserFormState: UserFormData = {
  name: "",
  email: "",
  age: 18
};

// 4. Create the state manager.
const { useCogsState } = createCogsState({
  userForm: {
    initialState: initialUserFormState,
    validation: {
      key: "userValidation",
      zodSchemaV4: userSchema, // Pass the schema for runtime validation
      onBlur: 'error'
    },
    formElements: {
      validation: ({ children, hasErrors, message }) => (
        <div className="form-field">
          {children}
          {hasErrors && <span className="error">{message}</span>}
        </div>
      )
    }
  }
});

function UserForm() {
  const userForm = useCogsState('userForm');

  return (
    <form>
      {/* Auto-debounced input with validation wrapper */}
      {userForm.name.$formElement(({ $inputProps }) => (
        <>
          <label>Name</label>
          <input {...$inputProps} />
        </>
      ))}

      {/* Custom debounce time */}
      {userForm.email.$formElement(({ $inputProps }) => (
        <>
          <label>Email</label>
          <input {...$inputProps} />
        </>
      ), { debounceTime: 500 })}

      {/* Custom form control */}
      {userForm.age.$formElement(({ $get, $update }) => (
        <>
          <label>Age</label>
          <input
            type="number"
            value={$get()}
            onChange={e => $update(parseInt(e.target.value))}
          />
        </>
      ))}
    </form>
  );
}
```

### Reading Validation State

Use `$validationErrors()` on an object state node to get validation summaries
for its immediate child fields.

```typescript
const userForm = useCogsState('userForm');

const validation = userForm.$validationErrors();
```

This returns an array of objects. Each item includes the field `path` plus the
current validation state for that path:

```typescript
[
  {
    path: ['name'],
    status: 'INVALID',
    severity: 'error',
    hasErrors: true,
    hasWarnings: false,
    message: 'Name is required',
    errors: ['Name is required'],
    warnings: [],
    allErrors: [
      {
        path: ['name'],
        source: 'client',
        severity: 'error',
        message: 'Name is required',
        code: 'too_small',
      },
    ],
    getData: () => '',
  },
];
```

Pass a type-safe string array to read only specific fields. This is useful for
multi-stage forms where a stage should not advance while selected fields have
errors.

```typescript
const stageValidation = userForm.$validationErrors(['name', 'email']);

if (stageValidation.some((field) => field.hasErrors)) {
  return;
}

goToNextStage();
```

The keys must exist on the object state node, so this is checked by TypeScript:

```typescript
userForm.$validationErrors(['name']); // ok
userForm.$validationErrors(['missingField']); // type error
```
