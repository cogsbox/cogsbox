export const libraries = ["shape", "state"] as const;
export type Library = (typeof libraries)[number];
export const names = { shape: "Shape", state: "State" };
export const descriptions = {
  shape:
    "Generate SQL and infer TypeScript types from one schema. Use it for form defaults and validation too.",
  state:
    "Read and edit fields directly in React. A change only notifies components that read that field.",
};

export const groups = [
  { id: "shape", title: "Shape" },
  { id: "state", title: "State" },
  { id: "both", title: "Shape + State" },
] as const;

export const steps = [
  {
    id: "schema",
    group: "shape",
    title: "Schema",
    heading: "One schema, three fields",
    note: 'The directory keeps track of how to reach each person. We start new contacts with email as their preferred method. On the `channel` field, `.client({ value: "email" })` sets that default in the app. The generated SQLite column is plain text.',
  },
  {
    id: "transforms",
    group: "shape",
    title: "Transforms",
    heading: "A boolean in React, an integer in SQLite",
    note: "The directory’s Active switch needs a boolean, while SQLite stores `1` or `0`. This time, `.client()` sets the type the app uses. The `toClient` and `toDb` functions translate the value when you read or write the record.",
  },
  {
    id: "fields",
    group: "shape",
    title: "Field types",
    heading: "Fields for the database and the interface",
    note: "The directory records where each contact was imported from. That’s useful in SQLite, so `sqlOnly` keeps `source` in the database schema. Whether a row is selected only matters on screen. Define `selected` with `s.client(false)` to give React that field without adding a column.",
  },
  {
    id: "schema-validation",
    group: "shape",
    title: "Schema validation",
    heading: "Check an email before saving",
    note: "An email address and an unfinished entry like `sam@` are both strings. Add `z.email()` to the email field so the schema can tell them apart. Call `safeParse()` on the client validator to get back either the checked data or an error you can show to the user.",
  },
  {
    id: "relations",
    group: "shape",
    title: "Define relations",
    heading: "One team, many contacts",
    note: "If the directory groups contacts by team, each contact can store the team’s ID. Renaming Studio then takes one update to the team record. The `hasMany` relation tells Shape to match a team’s `id` with the `teamId` on its contacts.",
  },
  {
    id: "query",
    group: "shape",
    title: "Query relations",
    heading: "Load a team’s contacts",
    note: "To display a team’s contacts, add `contacts: true` to the view. Shape returns the matching contacts and converts `active` to a boolean on each one. Sales has no contacts, so the same query returns an empty array and the screen can render it the same way.",
  },
  {
    id: "reactive",
    group: "state",
    title: "Reactive state",
    heading: "Each field has its own subscribers",
    note: "The directory shows a contact’s email and status in separate components. Each uses `$get()` to read the field it displays. Type in the email input and watch the render counts. The email display updates, and the status display stays put.",
  },
  {
    id: "collections",
    group: "state",
    title: "Collections",
    heading: "Editable rows in a collection",
    note: "To change a contact’s status, a plain `useState` handler has to find the contact and replace it in the array. State’s `$list` hands each row the fields for its contact. The row can flip the value with `person.active.$toggle()`.",
  },
  {
    id: "filter",
    group: "state",
    title: "Filter & sort",
    heading: "How a sorted row maps to the original array",
    note: "The first row on screen isn’t always the first record in the array. With this filter and sort, Lee appears at the top and Sam is still first in the source array. `$filter` and `$sort` keep Lee’s row connected to Lee, so the status button can use the same handler as before.",
  },
  {
    id: "selection",
    group: "state",
    title: "Selection",
    heading: "Edit the selected contact",
    note: "Click a contact to open its editor. The list uses `$toggleSelected()` to track your choice, and the editor calls `$getSelected()` to work with that same record. Change the email and the row reflects the edit. Click the selected row again to close the editor.",
  },
  {
    id: "integration",
    group: "both",
    title: "Integration",
    heading: "A store backed by the contact schema",
    note: "The React form needs a blank contact to start with. `createShapePlugin` takes the field types and defaults from the Shape schema. That’s why the Active switch starts off here, and why changing the default in the schema also changes new contacts in the form.",
  },
  {
    id: "forms",
    group: "both",
    title: "Forms",
    heading: "One email field shared by the form and card",
    note: "Type an email and watch the contact card. The card reads the same `email` field the input edits. `$formElement` supplies `$inputProps` to connect the input to that field, so the form and preview share one value.",
  },
  {
    id: "validation",
    group: "both",
    title: "Validation",
    heading: "Email validation before saving",
    note: "Try saving an incomplete email address. State’s `$validateGroup` runs the same rule from the Shape example and puts the error next to the input. Once the address passes, `parseForDb` validates the full record and prepares the SQLite row shown below.",
  },
] as const;

type Step = (typeof steps)[number];
export type StepId = Step["id"];
export type ShapeStep = Extract<Step, { group: "shape" }>["id"];
export type StateStep = Exclude<Step, { group: "shape" }>;
export type DirectoryStep = Extract<Step, { group: "state" }>["id"];
export type FormStep = Extract<Step, { group: "both" }>["id"];
