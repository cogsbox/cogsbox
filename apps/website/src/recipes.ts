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
      "This example starts with a list of products and their stock counts. Shape checks the rows before they go into State. Once the table plugin is registered, `$table()` turns that array into a searchable table. Pass it the columns you want to show.",
      "createPluginContext · createPlugin · array · createSchemaBox · createCogsState · $table",
      implementation,
    ),
    recipe(
      "Columns",
      "Column controls",
      "Hide Stock, then show it again. The quantities are still there because the plugin saves the layout in the array’s metadata. The same settings let you move a column without editing any of the rows.",
      "$table · reorder headers · visibility · pagination",
      table,
    ),
    recipe(
      "Facets",
      "Combined filters",
      "Choose Office, then search for “desk”. You’ll find the desk even if it was on another page. The plugin applies the room filter and search to the full list before dividing the results into pages.",
      "$table · filterBy · search",
      table,
    ),
    recipe(
      "Prices",
      "Cell formatting",
      "The lamp’s price is stored as `4900` cents and shown as $49.00. The `format` callback handles what appears in the cell. Sorting still compares the stored prices, so $49.00 comes before $125.00.",
      "$table · labels · format · numeric sort",
      table,
    ),
    recipe(
      "Branches",
      "Independent tables",
      "The East and West stores use the same table plugin. Filter East, visit West and switch back. East remembers your search and column order because the settings are attached to its inventory array.",
      "$table · watchPluginMeta · notifyPluginMeta",
      table,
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
      "A username form can give quick feedback using `clientCheck` and apply a stricter rule on the server. The sample name “sam” clears the three-character client check. It fails the server’s five-character minimum when you try to save it.",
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
      "Add a lamp twice. The basket should show two lamps on one line. `$uniqueInsert` matches on the item name and calls your update function to increase the quantity. A product with a different name gets a new line.",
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
      "Enter ticket 101 or 102. `$findWith` returns the matching record in State, so the button can toggle `done` on that ticket directly. Try 103 to see how the demo handles a missing ticket.",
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
      'A scoreboard can update the home score without rendering the away score again. Each `$isolate` block reads one value, and `reactiveType: "none"` keeps the parent out of those updates.',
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
      "A team roster form needs an input for each member. Configure `createShapePlugin` to include the `members` relation and it starts the form with the nested defaults. `$formElement` edits each member’s name directly in that roster.",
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
const textPlugin: Plugin = {
  title: "Text plugin",
  items: [
    recipe(
      "Methods",
      "URL slugs",
      "If your editor turns titles into URL slugs, put the rule in a plugin. `$slugify()` turns “Shape & State!” into `shape-state` and writes it back to the field, so every editor can use the same rule.",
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
      "The bookmark has a name. The fact that you pinned it is a separate preference. `$pin` stores that preference in metadata, so the button updates and the record still contains only the name.",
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
