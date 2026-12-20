import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { PluginRunner } from "cogsbox-state";
import { Code } from "./Code";
import featureSource from "./example/setup/features.ts?raw";
import stockSource from "./example/setup/stock.ts?raw";
import appSource from "./example/setup/App.tsx?raw";
import { CodeTabs } from "./CodeTabs";
import { ExampleNote } from "./ExampleNote";
import { TabList } from "./TabList";
import { pluginOverview, type Plugin } from "./recipes";

const capabilities = [
  [
    "Custom methods",
    "Use `.root()` for the whole stock object, `.number()` for every number and `.at()` for just the lamp count.",
  ],
  [
    "Initial state",
    "Give the store its starting values. The plugin creates `stock` when you register it.",
  ],
  [
    "State updates",
    "Use `.transformState()` to update existing data when plugin settings change. Lowering the limit here also lowers the count if it’s too high.",
  ],
  [
    "Metadata",
    "Keep track of whether a field was edited without changing its value. `$wasEdited()` updates when `$markEdited()` runs.",
  ],
  [
    "Event listeners",
    "Use `.onUpdate()` for changes to data and `.onFormUpdate()` for form events such as leaving a field.",
  ],
  [
    "React hooks",
    "Return a value from `.useHook()` to share it with other callbacks as `hookData`. This ref counts updates without causing a render.",
  ],
] as const;

const snippets = new Map(
  featureSource
    .split(/^\/\/ /m)
    .slice(1)
    .map((part) => {
      const [title, ...lines] = part.trim().split(/\r?\n/);
      return [title, lines.join("\n")];
    }),
);

export function PluginOverview() {
  return (
    <article className="cb-lab cb-plugin-overview" data-lib="state" aria-labelledby="plugin-title">
      <header className="cb-instruction">
        <h2 id="plugin-title">What is a State plugin?</h2>
        <ExampleNote>{pluginOverview.note}</ExampleNote>
      </header>
      <div className="cb-plugin-setup">
        <div>
          <h3>Create and register the plugin</h3>
          <ExampleNote>
            {
              "Name your plugin with `createPlugin()` and register it with `createCogsState()`. Here, `.number()` adds an `adjust` method that keeps stock from dropping below zero."
            }
          </ExampleNote>
          <Code file="stock.ts" source={stockSource.trim()} />
        </div>
        <div>
          <h3>Call it from a component</h3>
          <ExampleNote>
            {
              "State adds the `$` prefix. Call `lamps.$adjust(-1)` to sell one lamp. Inside the method, `ctx.$get()` and `ctx.$update()` read and change the lamp count."
            }
          </ExampleNote>
          <Code file="App.tsx" source={appSource.trim()} />
        </div>
      </div>
      <ExampleNote>
        {
          "Wrap your app in `PluginRunner` if a plugin uses React hooks, transforms state or listens for changes. You can skip it for a plugin that only adds methods."
        }
      </ExampleNote>
      <h3>What can a plugin do?</h3>
      <ExampleNote>
        {
          "These snippets use the same `createPlugin` as above. Import `z` from `zod` for options and `useRef` from `react` for hooks."
        }
      </ExampleNote>
      <table className="cb-data-table">
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col">Plugin code</th>
          </tr>
        </thead>
        <tbody>
          {capabilities.map(([title, description]) => (
            <tr key={title}>
              <th scope="row">
                <strong>{title}</strong>
                <ExampleNote>{description}</ExampleNote>
              </th>
              <td>
                <Code source={snippets.get(title)!} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <a className="cb-back-menu" href="#advanced">
        Back to examples menu
      </a>
    </article>
  );
}

type SourceStep = {
  title: string;
  file: string;
  code: string;
  explanation: string;
};

const chapterSource: Record<string, SourceStep[]> = {
  Register: [
    {
      title: "Define the method",
      file: "plugin.tsx",
      code: 'export const tablePlugin = createPlugin("table").array({ table });',
      explanation:
        "The key in `.array({ table })` determines the method name. State adds the prefix, so the component calls `$table()`.",
    },
    {
      title: "Call it on a list",
      file: "Register.tsx",
      code: 'return products.$table(["item", "stock"], { pageSize: 3 });',
      explanation:
        "The component supplies the columns and page size. It doesn’t need to pass `products` as an argument.",
    },
    {
      title: "Read the list inside the method",
      file: "plugin.tsx",
      code: "const arrayField = ctx.state;",
      explanation:
        "State supplies the first argument, `ctx`. For this call, `ctx.state` is `products`. If you call the method on a filtered list, it gets that filtered list.",
    },
  ],
  Columns: [
    {
      title: "Pass the column names and options",
      file: "Columns.tsx",
      code: 'return layout.$table(["item", "room", "stock"], {\n  customize: true,\n  pageSize: 3,\n});',
      explanation:
        "After `ctx`, the method receives the arguments in the order you supplied them. Here, `keys` holds the column names and `options` holds `customize` and `pageSize`.",
    },
    {
      title: "Keep the visible columns",
      file: "plugin.tsx",
      code: "const columns = order.filter((key) => !hidden.includes(key));",
      explanation:
        "The plugin filters the column names before building the rows. Hiding a column leaves the original records untouched.",
    },
  ],
  Facets: [
    {
      title: "Narrow the search",
      file: "Facets.tsx",
      code: 'return catalog.$table(["item", "room", "stock"], {\n  filterBy: "room",\n  pageSize: 2,\n});',
      explanation:
        "The plugin builds the dropdown from the rooms in the list. It checks the room first, then searches the visible columns.",
    },
    {
      title: "Sort before splitting into pages",
      file: "plugin.tsx",
      code: ".$sort((a, b) =>\n  sortBy ? compare(String(a[sortBy]), String(b[sortBy])) * (descending ? -1 : 1) : 0,\n);",
      explanation:
        "The plugin calls `$sort()` on the filtered list before it picks the rows for the current page. That keeps the order consistent across pages.",
    },
    {
      title: "Count the matches",
      file: "plugin.tsx",
      code: "const count = rows.$get().length;",
      explanation:
        "The row count tells you how many products matched, even when only two fit on the page.",
    },
  ],
  Prices: [
    {
      title: "Read the price in cents",
      file: "plugin.tsx",
      code: "const value = row[key]?.$get();",
      explanation: "For Lamp, the price is `4900`. The table sorts by this number.",
    },
    {
      title: "Choose what the cell shows",
      file: "plugin.tsx",
      code: "return <td key={key}>{format?.[key]?.(value) ?? value}</td>;",
      explanation:
        "A formatter turns `4900` into $49.00. It can also return a React element, like the Sold out label. Columns without a formatter show the original value.",
    },
  ],
  Branches: [
    {
      title: "Read the settings for this branch",
      file: "plugin.tsx",
      code: "const state: TableState = ctx.getFieldMetaData() ?? {};",
      explanation:
        "East and West each have their own array. The plugin reads the search and sort settings saved on the current array.",
    },
    {
      title: "Save the search",
      file: "plugin.tsx",
      code: "if (changes) ctx.setFieldMetaData({ page: 0, ...changes });",
      explanation:
        "Typing a new search saves it in the array’s metadata and takes you back to the first page.",
    },
    {
      title: "Refresh the table",
      file: "plugin.tsx",
      code: "ctx.notifyPluginMeta();",
      explanation:
        "`ctx.watchPluginMeta()` tells State which table is watching these settings. `notifyPluginMeta()` refreshes it after a change.",
    },
  ],
  History: [
    {
      title: "Add a method to numbers",
      file: "History.tsx",
      code: 'const historyPlugin = createPlugin("history").number({ history });',
      explanation:
        "Register the function with `.number()` so each numeric field gets a `$history()` method.",
    },
    {
      title: "Read the history for one field",
      file: "History.tsx",
      code: "const { value, set, undo, redo } = counts[item].$history();",
      explanation:
        "State passes the selected field to the method. The returned `undo` and `redo` functions only affect that field.",
    },
    {
      title: "Remember the previous count",
      file: "History.tsx",
      code: "set: (next: number) => move(next, { past: [value, ...past].slice(0, 20), future: [] }),",
      explanation:
        "Each edit keeps the last 20 counts. If you undo a change and then enter a new count, you can no longer redo the old change.",
    },
    {
      title: "Undo a change",
      file: "History.tsx",
      code: "move(past[0]!, { past: past.slice(1), future: [value, ...future] })",
      explanation:
        "Undo restores the most recent count and saves the current one for Redo. Redo moves it back.",
    },
    {
      title: "Keep the stock data clean",
      file: "History.tsx",
      code: "ctx.$update(to);\nctx.setFieldMetaData(stacks);\nctx.notifyPluginMeta();",
      explanation:
        "The plugin saves past and future counts in field metadata. That’s why Current quantities only shows the latest count for each item.",
    },
  ],
  Draft: [
    {
      title: "Use a hook to restore the draft",
      file: "Draft.tsx",
      code: 'const draftPlugin = createPlugin("draft")\n  .useHook(({ stateKey, initialiseState }) => {\n    const key = "draft:" + stateKey;\n    useEffect(() => restore(key, initialiseState), [key, initialiseState]);\n    return key;\n  })',
      explanation:
        "`.useHook()` lets the plugin run a React effect when the editor opens. The effect reads the saved order for this `stateKey` and calls `initialiseState()` to put it back.",
    },
    {
      title: "Save changes with the same key",
      file: "Draft.tsx",
      code: ".onUpdate(({ hookData: key, getState }) => {\n  if (key) save(key, order.parse(getState()));\n})",
      explanation:
        "State passes the value returned by `.useHook()` to `.onUpdate()` as `hookData`. Here that value is the storage key, so the plugin reads and writes the same draft.",
    },
    {
      title: "Clear the whole order",
      file: "Draft.tsx",
      code: ".root({ clearDraft: (ctx) => ctx.$update(empty) });",
      explanation:
        "`.root()` adds `$clearDraft()` to the order itself. One call clears both fields and triggers `.onUpdate()` just like any other edit.",
    },
    {
      title: "Remove the saved copy",
      file: "Draft.tsx",
      code: "if (draft.supplier || draft.notes) sessionStorage.setItem(key, JSON.stringify(draft));\nelse sessionStorage.removeItem(key);",
      explanation:
        "The plugin keeps a copy in this tab while either field has a value. Once both are empty, it removes the draft so it won’t come back on reload.",
    },
  ],
};

export function PluginGuide({
  plugin,
  target,
  onRead,
}: {
  plugin: Plugin;
  target: string;
  onRead?: (slug: string) => void;
}) {
  const tabId = useId();
  const guide = useRef<HTMLElement>(null);
  const reference = useRef<HTMLDivElement>(null);
  const preview = useRef(target);
  const [chapterId, setChapterId] = useState(target);
  const [view, setView] = useState(0);
  const [fileIndex, chooseFile] = useState(0);
  const [selected, select] = useState<SourceStep | undefined>(chapterSource[target]?.[0]);
  const chapter = plugin.items.find(({ id }) => id === chapterId) ?? plugin.items[0]!;
  const { Demo } = chapter;
  const selectedIndex = selected
    ? chapter.files.findIndex(({ file }) => file === selected.file)
    : fileIndex;
  const match = useMemo(
    () =>
      selected &&
      new RegExp(
        selected.code
          .split("\n")
          .filter((line) => /\w/.test(line))
          .map((line) => line.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("|"),
      ),
    [selected],
  );

  const showChapter = useCallback((id: string) => {
    if (id === preview.current) return;
    preview.current = id;
    setChapterId(id);
    chooseFile(0);
    select(chapterSource[id]?.[0]);
  }, []);

  useLayoutEffect(() => {
    showChapter(target);
    if (plugin.items.length === 1) return;

    const panel = guide.current!;
    const pane = reference.current!;
    const mast = document.querySelector(".cb-mast");
    const sections = Array.from(panel.querySelectorAll<HTMLElement>("[data-plugin-step]"));
    let reading = target;
    onRead?.(target.toLowerCase());

    function updateReading() {
      const panelBounds = panel.getBoundingClientRect();
      if (panelBounds.top >= innerHeight || panelBounds.bottom <= 0) return;
      const paneBounds = pane.getBoundingClientRect();
      const stacked = sections[0]!.getBoundingClientRect().right > paneBounds.left;
      const line =
        Math.max(
          panelBounds.top,
          mast?.getBoundingClientRect().bottom ?? 0,
          stacked ? paneBounds.bottom : 0,
        ) + 24;
      const current =
        sections.findLast((section) => section.getBoundingClientRect().top <= line) ?? sections[0]!;
      const id = current.dataset.pluginStep!;
      if (id === reading) return;
      reading = id;
      showChapter(id);
      onRead?.(id.toLowerCase());
    }

    window.addEventListener("scroll", updateReading, { passive: true });
    return () => window.removeEventListener("scroll", updateReading);
  }, [onRead, showChapter, plugin, target]);

  function lessonSource(id: string, step: SourceStep) {
    const previewSource = () => {
      showChapter(id);
      select(step);
    };
    return {
      tabIndex: 0,
      onPointerEnter: (event: PointerEvent) => {
        if (view === 1 && event.pointerType === "mouse") previewSource();
      },
      onFocus: () => {
        if (view === 1) previewSource();
      },
      onClick: () => {
        previewSource();
        setView(1);
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        previewSource();
        setView(1);
      },
    };
  }

  const source = (
    <CodeTabs
      files={chapter.files.map((entry) => ({
        ...entry,
        match: entry.file === selected?.file ? match : undefined,
        revealMatch: true,
      }))}
      label={`${plugin.title} source`}
      selected={selectedIndex}
      onSelect={(index) => {
        select(undefined);
        chooseFile(index);
      }}
    />
  );
  return (
    <article
      ref={guide}
      className="cb-lab cb-plugin-guide"
      data-lib="state"
      aria-label={plugin.title}
    >
      <div className="cb-plugin-lessons cb-guide-copy">
        <div className="cb-guide-chapters">
          {plugin.items.map((step, index) => (
            <section
              key={step.id}
              data-plugin-step={step.id}
              id={"plugin-" + step.id.toLowerCase()}
              aria-labelledby={"plugin-step-" + step.id}
            >
              {index === 0 && <span className="cb-plugin-name">{plugin.title}</span>}
              <h2 id={"plugin-step-" + step.id}>{step.title}</h2>
              <ExampleNote>{step.note}</ExampleNote>
              {index === 0 && <small>Choose a step to see it in the code.</small>}
              <ol className="cb-plugin-steps" role="list">
                {chapterSource[step.id]!.map((sourceStep) => (
                  <li
                    key={sourceStep.code}
                    className="cb-lesson-focus"
                    {...lessonSource(step.id, sourceStep)}
                  >
                    <h3>{sourceStep.title}</h3>
                    <Code file={sourceStep.file} source={sourceStep.code} />
                    <ExampleNote>{sourceStep.explanation}</ExampleNote>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <a className="cb-back-menu" href="#advanced">
          Back to examples menu
        </a>
      </div>
      <div ref={reference} className="cb-plugin-reference">
        <TabList
          className="cb-plugin-tabs"
          id={tabId}
          label={plugin.title + " view"}
          tabs={["Demo", "Code"]}
          active={view}
          onSelect={setView}
        />
        <div
          className="cb-plugin-client"
          role="tabpanel"
          id={tabId + "-panel-0"}
          aria-labelledby={tabId + "-tab-0"}
          hidden={view !== 0}
        >
          <section className={plugin.demoClass} aria-label="Live example">
            <PluginRunner>
              <Demo />
            </PluginRunner>
          </section>
        </div>
        <div
          role="tabpanel"
          id={tabId + "-panel-1"}
          aria-labelledby={tabId + "-tab-1"}
          hidden={view !== 1}
        >
          {view === 1 && source}
        </div>
      </div>
    </article>
  );
}
