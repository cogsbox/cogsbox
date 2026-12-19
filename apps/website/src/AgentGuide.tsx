import { useState } from "react";
import { Icon, Loupe } from "./Icons";
import { ComparisonMark, RuleArt } from "./Illustrations";
import { Code } from "./Code";
import { names, libraries } from "./catalog";
import { DirectoryTable } from "./example/DirectoryTable";
import usageSource from "./example/DirectoryTable.tsx?raw";
import pluginSource from "./example/plugin.tsx?raw";

const topics = [...libraries, "plugin"] as const;
type Topic = (typeof topics)[number];
const labels = { ...names, plugin: "Plugins" };

export function AgentGuide() {
  const [lib, setLib] = useState<Topic>("shape");
  return (
    <>
      <div className="cb-ailead">
        <div className="cb-aicopy">
          <div className="cb-smallcap">
            <Icon name="spark" size={17} />
            AI-assisted development
          </div>
          <h2>Less for AI to guess.</h2>
          <div className="cb-guide-intro">
            <p aria-hidden={lib !== "shape"}>
              An “Archived” checkbox uses a boolean in React and an integer in SQLite. The field’s
              transform tells a coding agent exactly how those values map to each other.
            </p>
            <p aria-hidden={lib !== "state"}>
              A carry-on view shows only part of a packing list. Each checkbox still updates the
              original item, even after the agent adds alphabetical sorting.
            </p>
            <p aria-hidden={lib !== "plugin"}>
              A State plugin gives arrays a typed table method. An agent can reuse the same search,
              sorting and pagination controls wherever the app displays a list.
            </p>
          </div>
        </div>
        <div className="cb-loupe" aria-hidden="true">
          <Loupe />
        </div>
      </div>
      <div className="cb-ai-inspect" data-lib={lib}>
        <div className="cb-aibar">
          <div className="cb-pick" role="group" aria-label="How each library helps a coding agent">
            {topics.map((id) => (
              <button key={id} data-lib={id} aria-pressed={lib === id} onClick={() => setLib(id)}>
                <Icon name={id} size={17} />
                {labels[id]}
              </button>
            ))}
          </div>
          <span className="cb-guidehint">
            {lib === "shape" && "The highlight shows the rule for the selected file."}
            {lib === "state" && "The highlight shows which line changes."}
            {lib === "plugin" && "Each table remembers its settings."}
          </span>
        </div>
        <div className="cb-guide-panels">
          <div className="cb-explainer" inert={lib !== "shape"}>
            <FieldRules />
          </div>
          <div className="cb-explainer" inert={lib !== "state"}>
            <AgentDecisions />
          </div>
          <div className="cb-explainer" inert={lib !== "plugin"}>
            <PluginGuide />
          </div>
        </div>
      </div>
    </>
  );
}

const folders = [
  {
    path: "db",
    files: [{ name: "schema.sql", snippet: "isArchived INTEGER NOT NULL", rule: ".sqlite(" }],
  },
  {
    path: "types",
    files: [{ name: "contact.ts", snippet: "isArchived: boolean", rule: ".client(" }],
  },
  {
    path: "pages/api/contacts",
    files: [
      { name: "index.ts", snippet: "isArchived: row.isArchived === 1", rule: "toClient:" },
      { name: "[id].ts", snippet: "isArchived: input.isArchived ? 1 : 0", rule: "toDb:" },
    ],
  },
] as const;

function FieldRules() {
  const [selected, select] = useState<string>("toClient:");
  const source = `isArchived: s
  .sqlite({ type: "int" })
  .client(() => z.boolean())
  .transform({
    toClient: n => n === 1,
    toDb: flag => flag ? 1 : 0
  })`;
  return (
    <>
      <div className="cb-twocol">
        <div className="cb-four">
          <div className="cb-rule-head">
            <ComparisonMark kind="cross" />
            <h3>One field across four files</h3>
            <p>
              <strong>The rules are scattered.</strong> The agent has to trace both API routes to
              see which number means “archived” and how to save it.
            </p>
          </div>
          <div className="cb-refs">
            {folders.map((folder) => (
              <div key={folder.path} className="cb-branch">
                <div className="cb-folder">
                  <Icon name="folder" size={18} />
                  {folder.path}/
                </div>
                {folder.files.map((file) => (
                  <button
                    key={file.name}
                    className="cb-filepick"
                    aria-pressed={selected === file.rule}
                    onClick={() => select(file.rule)}
                  >
                    <span className="cb-fname">
                      <span
                        className={file.name.endsWith(".sql") ? "cb-sql-icon" : "cb-ts-icon"}
                        aria-hidden="true"
                      >
                        {file.name.endsWith(".sql") ? "SQL" : "TS"}
                      </span>
                      {file.name}
                    </span>
                    <code>{file.snippet}</code>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="cb-one">
          <div className="cb-rule-head">
            <ComparisonMark kind="tick" />
            <h3>One Shape definition</h3>
            <p>
              <strong>The rules are explicit.</strong> The agent can see both types and reuse the
              same field definition to read and save contacts.
            </p>
          </div>
          <Code
            file="schema/contacts.ts"
            source={source}
            selected={source.split("\n").findIndex((line) => line.includes(selected))}
          />
        </div>
      </div>
      <AgentBenefits library="shape" />
    </>
  );
}

const requests = [
  {
    art: "check",
    prompt: "Let me tick off items.",
    question: "Should the row or its parent handle edits?",
    change: "$toggle",
    answer:
      "The agent can call it directly from the checkbox without passing an item ID up to the parent.",
  },
  {
    art: "bag",
    prompt: "Add a carry-on view.",
    question: "Can this view reuse the list’s edit handler?",
    change: "$filter",
    answer: "The agent adds a filter and reuses the checkbox. It still edits the original item.",
  },
  {
    art: "sort",
    prompt: "Now sort it A–Z.",
    question: "Which item does the first row edit now?",
    change: "$sort",
    answer:
      "The agent can add a sort and keep the same handler. State tracks the item as it moves.",
  },
] as const;

function PackingArt({ kind }: { kind: (typeof requests)[number]["art"] }) {
  return (
    <svg
      viewBox="0 0 108 84"
      aria-hidden="true"
      fill="none"
      stroke="#25232c"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="54" cy="73" rx="35" ry="4" stroke="none" fill="#ded9ea" />
      <path d="M8 47h6m-3-3v6M86 13h8m-4-4v8M93 59h5m-2.5-2.5v5" strokeWidth="1.1" />
      {kind === "check" && (
        <g transform="rotate(-8 52 43)">
          <rect x="26" y="11" width="49" height="61" rx="4" fill="#ffad6d" />
          <path d="M31 16h39v43l-8 8H31Z" fill="var(--paper)" />
          <path d="M62 67v-8h8M49 30h13m-13 13h12M49 56h7" />
          <path d="M40 19v-7h6a5 5 0 0 1 10 0h6v7Z" fill="#c9b5ff" />
          <path d="M37 26h8v8h-8zm0 13h8v8h-8z" fill="#bfa7ff" />
          <path d="m38 29 3 3 6-8m-9 18 3 3 6-8M37 52h8v8h-8z" />
          <path d="m58 57 21-31q5-3 8 4L66 61l-10 6Z" fill="#ff9345" />
          <path d="m58 57 8 4-10 6Zm18-26 8 5 3-6q-2-6-8-4Z" fill="#ffe1ae" />
        </g>
      )}
      {kind === "bag" && (
        <g transform="rotate(6 53 44)">
          <path d="M45 30V10h17v20M44 9h19" strokeWidth="3" />
          <path d="M37 66v5m33-5v5" strokeWidth="6" />
          <rect x="27" y="23" width="54" height="45" rx="8" fill="#e97939" />
          <rect x="27" y="23" width="46" height="45" rx="8" fill="#ffb16f" />
          <path d="M37 31v29m9-29v29m9-29v29m9-29v29" stroke="#aa5026" />
          <path d="M34 30v29m9-29v29m9-29v29m9-29v29" stroke="#ffe1b6" />
          <path d="M61 20q18-6 13 13" />
          <path d="m66 34 8-4 8 3 6 15-16 6Z" fill="#c7aeff" />
          <circle cx="74" cy="35" r="1.5" fill="var(--paper)" />
          <path d="m73 45 8-3" />
        </g>
      )}
      {kind === "sort" && (
        <g transform="rotate(-5 54 42)">
          <rect x="22" y="16" width="45" height="27" rx="4" fill="#ab8aee" />
          <rect x="22" y="12" width="45" height="27" rx="4" fill="#ded0ff" />
          <rect x="22" y="48" width="45" height="27" rx="4" fill="#ed8841" />
          <rect x="22" y="44" width="45" height="27" rx="4" fill="#ffcc9e" />
          <path d="m39 32 5-13 5 13m-8-4h6m-8 23h11L39 64h11" strokeWidth="2.6" />
          <path d="M76 19h6v33h7L79 65 69 52h7Z" fill="#ff9c54" />
        </g>
      )}
    </svg>
  );
}

const packingCode = `items
  .$filter(item => item.carryOn)
  .$sort(byName)
  .$list(({ name, packed }) => (
    <label>
      <input type="checkbox"
        checked={packed.$get()}
        onChange={() => packed.$toggle()} />
      {name.$get()}
    </label>
  ))`;

function AgentDecisions() {
  const [request, select] = useState<(typeof requests)[number]>(requests[2]);
  return (
    <>
      <div className="cb-twocol cb-packing">
        <div className="cb-four">
          <div className="cb-rule-head">
            <ComparisonMark kind="cross" />
            <h3>No established edit pattern</h3>
            <p>
              <strong>The agent sets the convention.</strong> A shared <code>togglePacked(id)</code>{" "}
              works well. The next agent has to find it or risk duplicating the update.
            </p>
          </div>
          <div className="cb-requests" role="group" aria-label="Packing list requests">
            {requests.map((step) => (
              <button
                key={step.change}
                aria-pressed={request === step}
                onClick={() => select(step)}
              >
                <PackingArt kind={step.art} />
                <span>
                  <strong>“{step.prompt}”</strong>
                  {step.question}
                </span>
                <Icon name="right" size={18} />
              </button>
            ))}
          </div>
        </div>
        <div className="cb-one">
          <div className="cb-rule-head">
            <ComparisonMark kind="tick" />
            <h3>State puts edits on the item</h3>
            <p aria-live="polite">
              <strong>
                Each row exposes <code>packed.$toggle()</code>.
              </strong>{" "}
              {request.answer}
            </p>
          </div>
          <Code
            file="PackingList.tsx"
            source={packingCode}
            selected={packingCode.split("\n").findIndex((line) => line.includes(request.change))}
          />
        </div>
      </div>
      <AgentBenefits library="state" />
    </>
  );
}

function PluginGuide() {
  const [list, setList] = useState<"contacts" | "companies">("contacts");
  const plugin = pluginSource.slice(pluginSource.indexOf("export const tablePlugin")).trim();
  const usage = usageSource
    .slice(usageSource.indexOf("  const { contacts"), usageSource.lastIndexOf("}"))
    .replace(/^  /gm, "")
    .trim();
  return (
    <>
      <div className="cb-twocol cb-packing cb-plugin">
        <div className="cb-four">
          <div className="cb-rule-head">
            <h3>One table plugin</h3>
            <p>
              The plugin adds <code>$table()</code> to arrays of records. It renders the table
              and handles search, sorting and pagination.
            </p>
          </div>
          <Code file="plugin.tsx" source={plugin} selected={1} />
        </div>
        <div className="cb-one">
          <div className="cb-rule-head">
            <h3>Different records, same API</h3>
            <p>
              The next agent picks the columns. Contacts and companies share no fields, but both get
              the same controls and keep their own settings.
            </p>
          </div>
          <div className="cb-table-demo">
            <Code
              file="Directory.tsx"
              source={usage}
              selected={usage.split("\n").findIndex((line) => line.includes(list + ".$table"))}
            />
            <div role="group" aria-label="Table source" className="cb-table-switch">
              {(["contacts", "companies"] as const).map((key) => (
                <button key={key} aria-pressed={key === list} onClick={() => setList(key)}>
                  {key === "contacts" ? "Contacts" : "Companies"}
                </button>
              ))}
            </div>
            <DirectoryTable list={list} />
          </div>
        </div>
      </div>
      <AgentBenefits library="plugin" />
    </>
  );
}

const benefits = {
  plugin: [
    {
      art: "plugin",
      title: "Table plugin · $table()",
      description: (
        <>
          The plugin stores column order, filters and pagination in field metadata.{" "}
          <a href="/examples?example=register">Explore the table plugin</a>
        </>
      ),
    },
    {
      art: "lookup",
      title: "Edit history · $history()",
      description: (
        <>
          An agent adding keyboard shortcuts can call <code>undo()</code> and <code>redo()</code> on
          the same history the toolbar uses. Both share one timeline.
        </>
      ),
    },
    {
      art: "relations",
      title: "Workflows · $machine()",
      description: (
        <>
          An agent can check <code>can()</code> to enable a Cancel button and call{" "}
          <code>send()</code> to dispatch the event. Both follow the same transition rules.
        </>
      ),
    },
  ],
  shape: [
    {
      art: "views",
      title: "One definition, multiple layers",
      description:
        "Agents can generate database schemas, client types, validation rules and form defaults from a single field definition.",
    },
    {
      art: "selection",
      title: "Explicit data boundaries",
      description:
        "Agents can declare which fields belong exclusively to the database or client. Shape handles what crosses each boundary.",
    },
    {
      art: "relations",
      title: "Schema-aware relationships",
      description:
        "Agents can compose nested data views from existing relationships, complete with inferred types and generated defaults.",
    },
  ],
  state: [
    {
      art: "lookup",
      title: "The data is the API",
      description:
        "Agents follow the structure of your data to discover available operations. Every field exposes methods appropriate to its type.",
    },
    {
      art: "reactivity",
      title: "Reactivity built into reads",
      description:
        "Agents can read state where it’s needed. State tracks those dependencies automatically, reducing the need to design selectors and subscriptions.",
    },
    {
      art: "plugin",
      title: "Teach agents your own operations",
      description:
        "Plugins let you attach typed, project-specific methods directly to relevant state paths, giving agents a consistent way to use your existing business logic.",
    },
  ],
} as const;

function AgentBenefits({ library }: { library: Topic }) {
  const heading = `${library}-benefits`;
  return (
    <section className="cb-benefits" aria-labelledby={heading}>
      <h3 id={heading}>
        {library === "plugin"
          ? "APIs your agents can build with State plugins"
          : `How ${names[library]} helps coding agents`}
      </h3>
      <div className="cb-benefit-grid">
        {benefits[library].map(({ art, title, description }) => (
          <div key={title}>
            <RuleArt kind={art} />
            <h4>{title}</h4>
            <p>{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
