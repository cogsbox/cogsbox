import type { ComponentType } from "react";
import type relationResults from "./example/relations/results.json";

const demos = import.meta.glob<ComponentType>("./example/advanced/*.tsx", {
  eager: true,
  import: "default",
});
const outputs = import.meta.glob<unknown>("./example/advanced/shape/*.ts", {
  eager: true,
  import: "result",
});
const sources = import.meta.glob<string>(
  [
    "./example/advanced/*.{ts,tsx}",
    "./example/advanced/shape/*.ts",
    "./example/schema.ts",
    "./example/plugin.tsx",
    "./example/table.ts",
    "./example/TableView.tsx",
  ],
  { eager: true, query: "?raw", import: "default" },
);

function exampleFiles(path: string, extras: string[]) {
  return [path, ...extras.map((file) => "./example/" + file)].map((key) => {
    const source = sources[key];
    if (!source) throw new Error("Missing source " + key);
    return { file: key.split("/").at(-1)!, source };
  });
}
function recipe(id: string, title: string, note: string, api: string, extras: string[] = []) {
  const path = "./example/advanced/" + id + ".tsx";
  const Demo = demos[path];
  if (!Demo) throw new Error("Missing demo " + id);
  return { id, title, note, api, Demo, files: exampleFiles(path, extras) };
}
function shape(id: string, title: string, note: string, api: string, extras: string[] = []) {
  const path = "./example/advanced/shape/" + id + ".ts";
  if (!(path in outputs)) throw new Error("Missing Shape example " + id);
  return { id, title, note, api, result: outputs[path], files: exampleFiles(path, extras) };
}

function relation(
  id: keyof typeof relationResults | "Relations",
  title: string,
  note: string,
  api: string,
) {
  return { id, title, note, api, walkthrough: true as const };
}

const implementation = ["plugin.tsx", "table.ts", "TableView.tsx"];
const table = ["advanced/inventory.ts", ...implementation];
const relations = ["advanced/relations.ts"];

type Plugin = {
  title: string;
  items: ReturnType<typeof recipe>[];
  layout?: "table";
};

const tablePlugin: Plugin = {
  title: "Table plugin",
  layout: "table",
  items: [
    recipe(
      "Register",
      "Setup",
      "Shape validates the product rows before they enter the store. Registering `tablePlugin` with `createCogsState` gives array fields a `$table()` method. Here, `shop.products.$table()` displays the item and stock columns.",
      "createPluginContext · createPlugin · array · createSchemaBox · createCogsState · $table",
      implementation,
    ),
    recipe(
      "Columns",
      "Column controls",
      "With `customize` enabled, dragging a header or using its arrows changes the column order. The plugin keeps that order, hidden columns and page size in the array’s metadata, so the product records stay intact.",
      "$table · reorder headers · visibility · pagination",
      table,
    ),
    recipe(
      "Facets",
      "Combined filters",
      "The room filter and text search both apply before pagination. Office has three products, so they span two pages. Searching for “desk” within Office leaves one match on the first page.",
      "$table · filterBy · search",
      table,
    ),
    recipe(
      "Prices",
      "Cell formatting",
      "The Retail column displays `4900` cents as $49.00. Sorting still uses the cent values, so $49.00 comes before $125.00. The same formatting option turns a stock count of zero into “Sold out”.",
      "$table · labels · format · numeric sort",
      table,
    ),
    recipe(
      "Branches",
      "Independent tables",
      "East and West use the same table plugin. Each array has its own metadata, so a filter or column order set on East is still there after a visit to West.",
      "$table · watchPluginMeta · notifyPluginMeta",
      table,
    ),
  ],
};
export const schemaRelations = {
  title: "Schema Box relations",
  items: [
    relation(
      "Relations",
      "Teams and members",
      "Each member belongs to one team. The `teamId` column points to that team’s `id`. Sam and Ava both have `teamId = 1`, so they belong to Studio.",
      "schema sqlite generateSQL reference foreign keys stored rows database tables data insert createSchemaBox fromKey toKey",
    ),
    relation(
      "Many",
      "One to many",
      "A team’s `hasMany` relation collects every matching member into an array. With `members: true`, the query returns Studio with Sam and Ava.",
      "hasMany reference findById createView",
    ),
    relation(
      "One",
      "Many to one",
      "In the other direction, each member’s `teamId` matches one team. The `hasOne` relation gives each member a single `team` object.",
      "hasOne reference findMany createView",
    ),
    relation(
      "Nested",
      "Nested relations",
      "Each task stores its owner’s ID in `memberId`. Nesting `tasks: true` inside `members` puts Sketch under Sam and Review under Ava.",
      "hasMany reference findById createView",
    ),
    relation(
      "Profile",
      "One to one",
      "The primary key of `profiles` is `memberId`, so each member can have at most one profile. Sam’s ID matches the Designer profile.",
      "hasOne primary key findById createView",
    ),
    relation(
      "Junction",
      "Many to many",
      "Each row in `task_tags` links one task to one tag. Sketch has two tags and shares Priority with Review. The view includes the matching `tag` inside each link.",
      "hasMany hasOne reference junction table findMany createView",
    ),
    relation(
      "Views",
      "Named views",
      "`addViews` makes a selection reusable by name. Both queries fetch Studio. The `roster` view includes its members, while `board` also includes each member’s tasks.",
      "addViews findById createView",
    ),
    relation(
      "Defaults",
      "Nested defaults",
      "`defaults()` creates a new team from the schema without querying SQLite. The `count` values on `hasMany` give it two members with one task each. Those counts apply to new records and place no limit on query results.",
      "hasMany defaults createView",
    ),
  ],
};
const fields = {
  title: "Fields and validation",
  items: [
    shape(
      "Derived",
      "Derived fields",
      "The same name has two representations. `toClient` combines the fields into “Ava Chen” for display. `toDb` builds the search key “chen, ava” for the database.",
      "derive · forClient · forDb · sqlOnly",
    ),
    shape(
      "Layers",
      "Validation layers",
      "The value “sam” is a string and meets the three-character minimum in `clientCheck`. The server requires five characters, which explains why only the server check returns `false`.",
      "clientCheck · server · validators · safeParse",
    ),
    shape(
      "Dates",
      "Cross-field rules",
      "Both dates are valid strings, but April 10 is earlier than the April 12 departure. The server rule compares both fields and assigns the error to `end`, where the return date can be corrected.",
      "refine · validators · server",
    ),
    shape(
      "Patch",
      "Partial updates",
      "`parsePatchForDb` transforms only the supplied fields. An active status of `true` becomes `1` for SQLite. An email-only update leaves the status untouched.",
      "parsePatchForDb · partial · transforms",
      ["schema.ts"],
    ),
    shape(
      "Pick",
      "Form subsets",
      "`pick` creates a smaller schema that keeps the email validation rule. The input also contains `active`, but the parsed result contains only the email address.",
      "schemas · pick · safeParse",
      ["schema.ts"],
    ),
    shape(
      "Drafts",
      "Temporary IDs",
      "A new note has a temporary string ID that starts with `draft-`. A saved note has an integer ID. `isClientRecord` uses that difference to identify the draft.",
      "generateDefaults · isClientRecord · primary key",
    ),
  ],
};
const state = {
  title: "Collections and reactivity",
  items: [
    recipe(
      "Basket",
      "Merge duplicates",
      "`$uniqueInsert` matches rows by item name. Adding another lamp increases the existing row’s count, while the first desk gets its own row.",
      "$uniqueInsert · $cut · $get",
    ),
    recipe(
      "Batch",
      "Batch insert",
      "Each nonempty name becomes a guest record. `$insertMany` adds the whole batch at once, and `$cutThis` removes the guest associated with a particular row.",
      "$insertMany · $cutThis · $list",
    ),
    recipe(
      "Lookup",
      "Find and edit",
      "`$findWith` finds a ticket by ID. For 101 or 102, the title button toggles `done` on the original ticket, which updates the JSON below. ID 103 has no match.",
      "$findWith · $toggle · $get",
    ),
    recipe(
      "Tags",
      "Toggle values",
      "The array holds the selected tag names. `$toggleByValue` adds a missing name or removes an existing one, so selecting Design twice returns the array to its starting state.",
      "$toggleByValue · $update",
    ),
    recipe(
      "Total",
      "Reactive totals",
      "`$derive` reads both hours and rate. At four hours and $60 per hour, the total is $240. Changing either value recalculates the total.",
      "$derive · $get · $update",
    ),
    recipe(
      "Isolate",
      "Isolated rendering",
      'Each `$isolate` block subscribes to one score. A home point updates the Home display independently of Away. The parent opts out of these updates with `reactiveType: "none"`.',
      "$isolate · reactiveType",
    ),
  ],
};
const integration = {
  title: "Forms and data",
  items: [
    recipe(
      "Roster",
      "Editable relations",
      "The roster view supplies two members through `defaults()`. State gives each input access to its member’s `name` field, so an edit changes just that name in the roster below.",
      "createCogsState · defaults · $list · $update",
      relations,
    ),
    recipe(
      "Groups",
      "Validation groups",
      "`$validateGroup` checks the fields named in the call. The name and address checks can run separately or together. Editing a field with an error rechecks just that field.",
      "createShapePlugin · $validateGroup",
    ),
    recipe(
      "Adapter",
      "Save and reload",
      "`$save` passes the memo to an in-memory adapter. `$load` restores the last saved title, replacing unsaved edits. A page refresh resets the adapter.",
      "createShapePlugin · $save · $load · $status",
    ),
  ],
};
const textPlugin: Plugin = {
  title: "Text plugin",
  items: [
    recipe(
      "Methods",
      "URL slugs",
      "The plugin adds `$slugify()` to primitive fields. It lowercases the title, replaces runs of punctuation and spaces with hyphens, and writes the result back to the field. “Shape & State!” becomes `shape-state`.",
      "createPluginContext · primitive · $slugify · custom methods",
    ),
  ],
};
const bookmarksPlugin: Plugin = {
  title: "Bookmarks plugin",
  items: [
    recipe(
      "Metadata",
      "Pin a link",
      "`$pin` stores a flag in each link’s metadata. `$pinned` watches that flag, so the button label changes while the stored records still contain just the link names.",
      "createPluginContext · object · watchPluginMeta · notifyPluginMeta · field metadata",
    ),
  ],
};

const plugins = {
  title: "Plugins",
  items: [tablePlugin, textPlugin, bookmarksPlugin],
};

export const libraries = [
  { title: "Shape", groups: [plugins, schemaRelations, fields] },
  { title: "State", groups: [state] },
  { title: "Shape + State", groups: [integration] },
];

export const examples = libraries.flatMap((library) =>
  library.groups.flatMap((group) =>
    group.items.flatMap((entry) => {
      const plugin = "items" in entry ? entry : undefined;
      const demos = "items" in entry ? entry.items : [entry];
      return demos.map((item) => {
        const searchText = [
          library.title,
          group.title,
          plugin?.title,
          item.title,
          item.api,
          item.note.replaceAll("`", ""),
        ]
          .join(" ")
          .toLowerCase();
        return { ...item, library, group, entry, plugin, searchText, slug: item.id.toLowerCase() };
      });
    }),
  ),
);
