export const libraries = ["shape", "state"] as const;
export type Library = (typeof libraries)[number];
export const names = { shape: "Shape", state: "State" };
export const descriptions = {
  shape:
    "Shape uses one schema to generate SQL columns, infer TypeScript types and supply form defaults and validation rules.",
  state:
    "State connects React inputs to typed fields. Each component subscribes to the values it reads.",
};

export const groups = [
  { id: "shape", title: "Shape" },
  { id: "state", title: "State" },
  { id: "both", title: "Shape + State" },
] as const;

export const steps = [
  {
    group: "shape",
    title: "Schema",
    heading: "One schema, two fields",
    note: "The contact schema declares email as text and active as an integer. Shape uses those definitions for the SQL table, the TypeScript types and the initial values of a new contact.",
  },
  {
    group: "shape",
    title: "Transforms",
    heading: "A boolean in React, an integer in SQLite",
    note: "The switch needs a boolean. On read, `toClient` turns 1 into true. On write, `toDb` turns false into 0. The same SQLite column works for both versions of the schema.",
  },
  {
    group: "state",
    title: "Reactive state",
    heading: "Each field has its own subscribers",
    note: "The two readouts show fields from the same contact. Each subscribes to the field it reads with `$get()`, so editing the email updates only the email readout.",
  },
  {
    group: "state",
    title: "Collections",
    heading: "Editable rows in a collection",
    note: "`$list` gives each row access to its contact’s fields. The status button calls `person.active.$toggle()` on that contact, so the handler needs no array index.",
  },
  {
    group: "state",
    title: "Filter & sort",
    heading: "How a sorted row maps to the original array",
    note: "`$filter` and `$sort` change which contacts appear and in what order. Each row still points to the original contact, so changing its status updates the right entry even when the row moves.",
  },
  {
    group: "state",
    title: "Selection",
    heading: "Selection follows the contact",
    note: "`$setSelected` marks a contact in the original collection. The label reads it with `$getSelected()`, so the same address stays selected even when a filter hides its row.",
  },
  {
    group: "both",
    title: "Integration",
    heading: "A store backed by the contact schema",
    note: "`createShapePlugin` connects the schema to State. The store gets its field types and initial values from Shape, including the boolean default for the Active switch.",
  },
  {
    group: "both",
    title: "Forms",
    heading: "One email field shared by the form and card",
    note: "`$inputProps` supplies the input’s value and event handlers. The contact card reads the same field, so it shows edits as they happen.",
  },
  {
    group: "both",
    title: "Validation",
    heading: "Email validation before saving",
    note: "Save runs the schema’s email rule. An invalid address produces an error beside the input. A valid one shows the row that `toDb` would write to SQLite. This example only previews the row.",
  },
] as const;
