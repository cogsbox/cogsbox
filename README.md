# Cogsbox

Define a field once and use it in your SQL table, TypeScript types and React form. **Shape** describes how the data is stored and validated. **State** lets React components read and edit individual fields. Use them together or install either library on its own.

[Website](https://cogsbox.com/) · [Interactive examples](https://cogsbox.com/examples) · [Contributing](CONTRIBUTING.md)

| Library | What you can do | Install |
| --- | --- | --- |
| [Shape](packages/cogsbox-shape) | Define columns, infer TypeScript types, validate with Zod and convert between database rows and client values. | `npm install cogsbox-shape zod@4` |
| [State](packages/cogsbox-state) | Bind React inputs to typed fields, edit nested lists and subscribe to the values a component reads. | `npm install cogsbox-state zod@4` |

> [!IMPORTANT]
> Both libraries are experimental. APIs can change between releases. Use them for testing and prototyping.

## Try it with a checkbox

A contact's `active` flag is a boolean in React and an integer in SQLite. Shape defines the conversion once. State lets the checkbox work directly with the boolean.

In a React 18 or 19 TypeScript project, install both libraries.

```sh
npm install cogsbox-shape cogsbox-state zod@4
```

Save this as `ContactStatus.tsx` and render `<ContactStatus />` in your app.

```tsx
import { createSchemaBox, s, schema } from 'cogsbox-shape';
import { createShapePlugin } from 'cogsbox-shape/state';
import { createCogsState } from 'cogsbox-state';
import { z } from 'zod';

const contact = schema({
  _tableName: 'contacts',
  active: s.sqlite({ type: 'int' })
    .client(() => z.boolean())
    .transform({
      toClient: (value) => value === 1,
      toDb: (checked) => (checked ? 1 : 0),
    }),
});

const box = createSchemaBox({ contact }, {});
const { useCogsState } = createCogsState({}, { plugins: [createShapePlugin(box)] });

export function ContactStatus() {
  const contact = useCogsState('contact');
  const active = contact.active.$get();
  const row = box.contact.transforms.toDb(contact.$get());

  return (
    <label>
      <input type="checkbox" checked={active} onChange={() => contact.active.$toggle()} />
      Active · React {String(active)} · SQLite {row.active}
    </label>
  );
}
```

Check the box to see **React true · SQLite 1**. Uncheck it to see **React false · SQLite 0**. The example previews the row in memory. Your app decides when to write it to the database.

## Explore further

- [Query SQLite or Cloudflare D1 with Shape’s ORM](packages/cogsbox-shape/docs/database.md) using typed inserts, updates and related records.
- [Build a React form](packages/cogsbox-shape/docs/state.md) with defaults and validation from Shape, then connect your own load and save handlers.
- [Extend State with plugins](packages/cogsbox-state/PLUGINS.md) to add methods to fields and collections.
- [Run the SQLite playground](apps/playground) to try inserts, partial updates and server-side validation against an in-memory database.

For the latest examples, [run the website locally](CONTRIBUTING.md#run-the-examples-locally).
