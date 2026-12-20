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

const implementation = ["plugin.tsx"];
const relations = ["advanced/relations.ts"];

export type Plugin = {
  title: string;
  items: ReturnType<typeof recipe>[];
  demoClass: string;
};

const tablePlugin: Plugin = {
  title: "Table plugin",
  demoClass: "cb-table-demo",
  items: [
    recipe(
      "Register",
      "Add a method to arrays",
      "Define `table` once with `.array()` and you can call `$table()` on any list of products. State passes the list into the method for you.",
      "array · $table · $filter · $sort · $list",
      implementation,
    ),
    recipe(
      "Columns",
      "Pass options to the method",
      "The same `$table()` method can show different columns on different screens. Each component passes its own column names and options.",
      "$table · reorder headers · visibility · pagination",
      implementation,
    ),
    recipe(
      "Facets",
      "Use State inside a method",
      "`ctx.state` still has all the usual State methods. The plugin can call `$filter()` and `$sort()` directly on the list it receives.",
      "$table · filterBy · search",
      implementation,
    ),
    recipe(
      "Prices",
      "Return JSX from a method",
      "A plugin method can return a React element. Here, `$table()` builds the rows and lets the component decide how to display each value.",
      "$table · labels · format · numeric sort",
      implementation,
    ),
    recipe(
      "Branches",
      "Store settings on each array",
      "Both branches use the same plugin. Saving the settings in field metadata gives each array its own search and sort order without adding anything to the products.",
      "$table · watchPluginMeta · notifyPluginMeta",
      implementation,
    ),
  ],
};
export const schemaRelations = {
  title: "ORM and relations",
  items: [
    relation(
      "Relations",
      "Teams and members",
      "This example follows a project team from its roster to a task board. Start with two tables. Sam and Ava belong to Studio because their `teamId` matches Studio’s `id`. Shape generates the foreign key from `reference`, so both records can keep pointing to Studio if the team changes its name.",
      "schema sqlite generateSQL reference foreign keys stored rows database tables data insert createSchemaBox fromKey toKey",
    ),
    relation(
      "Orm",
      "ORM reads and writes",
      "Start by adding Jo to Studio. Move Jo to Sales by updating only `teamId`, then delete the member. These methods come from `connect(box, db)`, and the ORM uses the schema to validate and convert values before writing them.",
      "cogsbox-shape/db SQLite database CRUD insert update delete findById ids full",
    ),
    relation(
      "Many",
      "One to many",
      "Open Studio’s roster by asking for `members: true` in the team view. The result has Sam and Ava in its `members` array, so the roster can render the names without grouping the database results itself.",
      "hasMany reference findById createView",
    ),
    relation(
      "One",
      "Many to one",
      "On a page that lists people, each row might need to show the person’s team. With `team: true`, Shape fetches the teams together and gives each member a `team` object. Sam and Ava can both display Studio without separate lookups.",
      "hasOne reference findMany createView",
    ),
    relation(
      "Nested",
      "Nested relations",
      "For the task board, show each member’s work under their name. Put `tasks: true` inside `members` in the view. Shape loads the tasks together and uses `memberId` to put Sketch under Sam and Review under Ava.",
      "hasMany reference findById createView",
    ),
    relation(
      "Profile",
      "One to one",
      "A member can have one profile with extra details such as a role. The primary key on `profiles.memberId` prevents a second profile for the same person. The `hasOne` relation gives the app a single `profile` object to read.",
      "hasOne primary key findById createView",
    ),
    relation(
      "Junction",
      "Many to many",
      "A task can have several tags, and several tasks can share a tag. Sketch and Review both use Priority. Each has its own link in `task_tags`, so you can untag Sketch without changing Review or deleting Priority.",
      "hasMany hasOne reference junction table findMany createView",
    ),
    relation(
      "Views",
      "Named views",
      "The roster needs members. The board needs members and their tasks. Register the two views with `addViews` so each screen can request the shape it needs by name.",
      "addViews findById createView",
    ),
    relation(
      "Defaults",
      "Nested defaults",
      "A new-team form can open with two blank member rows and a task for each member. `defaults()` fills in those rows from the `count` settings on the relations. A query for an existing team still returns the records that actually belong to it.",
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
      "The directory displays “Ava Chen”, but the database keeps a normalized name for searches. `derive` builds both from the same first and last names. The form only asks the user to enter their name once.",
      "derive · forClient · forDb · sqlOnly",
    ),
    shape(
      "Layers",
      "Validation layers",
      "All three names are strings, so they pass the basic client schema. `clientChecked` also runs the three-character minimum from `clientCheck`. The server requires five characters, so “sam” passes the form check but fails on save.",
      "clientCheck · server · validators · safeParse",
    ),
    shape(
      "Dates",
      "Cross-field rules",
      "In a trip form, the return date has to come after the departure date. `refine` lets the schema check both values together. It attaches the error to `end` so the form can display it next to the return date.",
      "refine · validators · server",
    ),
    shape(
      "Patch",
      "Partial updates",
      "If someone changes a contact’s status while you edit the email, saving an old copy of the whole contact could undo their change. `parsePatchForDb` validates and converts just the fields you send. Use the full record for rules that depend on several fields.",
      "parsePatchForDb · partial · transforms",
      ["schema.ts"],
    ),
    shape(
      "Pick",
      "Form subsets",
      "If a settings page only changes an email address, it can reuse the email field from the contact schema with `pick`. Parsing drops the other fields, so the result is ready to send as an email-only update.",
      "schemas · pick · safeParse",
      ["schema.ts"],
    ),
    shape(
      "Drafts",
      "Temporary IDs",
      "A note can appear in the editor before it has a database ID. `generateDefaults()` gives it a temporary string ID. `isClientRecord` recognizes the draft, which tells your app to insert it when you save.",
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
      "The basket starts with one lamp. Click Add lamp once to see two lamps on the same line. `$uniqueInsert` matches the item name and calls your update function to increase the count. Click Add desk to create a new line.",
      "$uniqueInsert · $map · $cutThis",
    ),
    recipe(
      "Batch",
      "Batch insert",
      "Paste several names into the guest list to add them with one `$insertMany` call. The Remove button acts on the row’s own record through `$cutThis`. Two guests can have the same name and still be removed separately.",
      "$insertMany · $cutThis · $list",
    ),
    recipe(
      "Lookup",
      "Find and edit",
      "Click the title of ticket 101 and watch `done` change in the list below. `$findWith` gives you the record in State, so `ticket.done.$toggle()` edits the original ticket. Enter 102 to edit the other ticket or 103 to see what happens when there’s no match.",
      "$findWith · $toggle · $get",
    ),
    recipe(
      "Tags",
      "Toggle values",
      "Click a tag to add it to the selection, then click it again to remove it. `$toggleByValue` handles both actions. The array drives the buttons and already contains the values you’d submit.",
      "$toggleByValue · $update",
    ),
    recipe(
      "Total",
      "Reactive totals",
      "An estimate comes from hours multiplied by the hourly rate. `$derive` tracks both values, so moving either slider updates the total. The store only needs to keep the two inputs.",
      "$derive · $get · $update",
    ),
    recipe(
      "Isolate",
      "Isolated rendering",
      'Click Home +1 and watch the render counts. Only Home should render again. Each `$isolate` block tracks the field it reads with `$get()`. Setting `reactiveType: "none"` keeps the parent from rendering again when `$update()` changes a score.',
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
      "Edit a name and watch the matching member change in the roster data. In `relations.ts`, `count: 2` creates two default members. In `Roster.tsx`, `with: { members: true }` includes them in the form, and `$formElement` connects each input to its member’s name.",
      "createShapePlugin · createCogsState · defaults · $list · $formElement",
      relations,
    ),
    recipe(
      "Groups",
      "Validation groups",
      "A multi-step invite form might ask for a name before it asks for an email address. `$validateGroup` checks the form and reports issues for the fields you request. Each `$formElement` can read its own message.",
      "createShapePlugin · $validateGroup · $formElement",
    ),
    recipe(
      "Adapter",
      "Save and reload",
      "Save the memo title, change it and click Reload saved. The form calls `$save` and `$load`, and the adapter handles where the memo goes. This example stores it in memory, so refreshing clears the saved edit.",
      "createShapePlugin · $save · $load · $status",
    ),
  ],
};
export const pluginOverview = {
  id: "Plugins",
  title: "Plugin overview",
  overview: true as const,
  note: "Each field in State has methods. For example, `lamps.$get()` reads the stock count and `lamps.$update(3)` sets it to three. A plugin lets you add your own methods, like `lamps.$adjust(-1)` to sell one lamp.",
  api: "createPluginContext createPlugin PluginRunner root array object number string boolean primitive field at initialState transformState useHook onUpdate onFormUpdate hookData getFieldMetaData setFieldMetaData watchPluginMeta notifyPluginMeta options",
};

const historyPlugin: Plugin = {
  title: "History plugin",
  demoClass: "cb-recipe cb-plugin-demo",
  items: [
    recipe(
      "History",
      "Give each field its own history",
      "The plugin adds `$history()` to numeric fields. Each field keeps its own undo and redo history in metadata, so changing one stock count leaves the others alone.",
      "createPluginContext number $history undo redo watchPluginMeta notifyPluginMeta getFieldMetaData setFieldMetaData",
    ),
  ],
};
const draftPlugin: Plugin = {
  title: "Draft plugin",
  demoClass: "cb-recipe cb-plugin-demo",
  items: [
    recipe(
      "Draft",
      "Save and restore a state object",
      "The plugin saves the order whenever it changes and restores it when the form opens. Components only need to update State. The plugin handles storage.",
      "createPluginContext PluginRunner useHook onUpdate root sessionStorage autosave restore form $clearDraft",
    ),
  ],
};

const plugins = {
  title: "Plugins",
  items: [pluginOverview, tablePlugin, historyPlugin, draftPlugin],
};

export const libraries = [
  { title: "Shape", groups: [schemaRelations, fields] },
  { title: "State", groups: [plugins, state] },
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
