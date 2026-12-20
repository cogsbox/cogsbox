import { formatResult } from "./formatResult";
import { useLayoutEffect, useRef } from "react";
import { schemaRelations } from "./recipes";
import { WalkthroughCode } from "./WalkthroughCode";
import { ExampleNote } from "./ExampleNote";
import { SqlCode } from "./SqlCode";
import database from "./example/relations/database.json";
import results from "./example/relations/results.json";
import schema from "./example/relations/teams/schema.ts?raw";
import mappings from "./example/relations/teams/relations.ts?raw";
import setup from "./example/relations/database.ts?raw";
import tasks from "./example/relations/teams/tasks.ts?raw";
import profiles from "./example/relations/teams/profiles.ts?raw";
import tags from "./example/relations/teams/tags.ts?raw";

const queries = import.meta.glob<string>("./example/relations/teams/[A-Z]*.ts", {
  eager: true,
  query: "?raw",
  import: "default",
});

function Source({ name, source }: { name: string; source: string }) {
  return (
    <div className="cb-code">
      <div className="cb-codehead">{name}</div>
      <WalkthroughCode file={name} source={source} />
    </div>
  );
}

type Stage = keyof typeof database;

function Tables({ stage }: { stage: Stage }) {
  const tables: Record<string, Record<string, number | string>[]> = database[stage].tables;
  return (
    <div className="cb-db-rows">
      {Object.entries(tables).map(([name, rows]) => {
        const keys = Object.keys(rows[0]!);
        return (
          <table key={name} className="cb-data-table">
            <caption>{name}</caption>
            <thead>
              <tr>
                {keys.map((key) => (
                  <th key={key} scope="col">
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {keys.map((key) => (
                    <td key={key}>{row[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      })}
    </div>
  );
}

function DatabaseOutput({ stage }: { stage: Stage }) {
  const { sql, inserts } = database[stage];
  return (
    <div className="cb-database">
      <Tables stage={stage} />
      <div className="cb-flow-output">
        <div className="cb-codehead">Generated SQL</div>
        <SqlCode file={stage === "rows" ? "schema.sql" : stage + ".sql"} source={sql} />
      </div>
      <details>
        <summary>{stage === "rows" ? "Inserts and setup commands" : "Inserts"}</summary>
        <div className="cb-flow-output">
          <SqlCode file={stage + " inserts"} source={inserts} />
        </div>
        {stage === "rows" && (
          <pre className="cb-command-line">
            {
              'npx cogsbox-shape generate-sql schema.ts -o schema.sql\nsqlite3 board.sqlite ".read schema.sql"\nsqlite3 board.sqlite ".read rows.sql"'
            }
          </pre>
        )}
      </details>
    </div>
  );
}

function Setup() {
  return (
    <>
      <div className="cb-flow-pair">
        <Source name="schema.ts" source={schema} />
        <DatabaseOutput stage="rows" />
      </div>
      <div className="cb-flow-pair cb-mapping">
        <Source name="relations.ts" source={mappings} />
        <div>
          <p>
            Studio’s roster starts with the team and needs to find its members. Sam’s profile starts
            with a member and needs to find his team. Set up both lookups in{" "}
            <code>createSchemaBox</code> using the same foreign key.
          </p>
          <p>
            For the roster, <code>fromKey</code> is the team’s <code>id</code> and{" "}
            <code>toKey</code> is the member’s <code>teamId</code>. For the profile, start from the
            member’s <code>teamId</code> and look for a team with that <code>id</code>.
          </p>
          <details>
            <summary>SQLite connection</summary>
            <Source name="database.ts" source={setup} />
          </details>
        </div>
      </div>
    </>
  );
}

const additions = {
  Nested: { stage: "tasks", source: tasks, label: "Tasks" },
  Profile: { stage: "profiles", source: profiles, label: "Profiles" },
  Junction: { stage: "tags", source: tags, label: "Tags and task links" },
} as const;

function ExampleBody({ id }: { id: (typeof schemaRelations.items)[number]["id"] }) {
  if (id === "Relations") return <Setup />;
  const source = queries["./example/relations/teams/" + id + ".ts"]!;
  const extra = id === "Nested" || id === "Profile" || id === "Junction" ? additions[id] : null;
  return (
    <>
      <div className="cb-flow-pair">
        <Source name={id + ".ts"} source={source} />
        <div className="cb-flow-output">
          <div className="cb-codehead">
            {id === "Defaults" ? "Generated defaults" : "Query result"}
          </div>
          <pre aria-label="Result">{formatResult(results[id])}</pre>
        </div>
      </div>
      {extra && (
        <details>
          <summary>{extra.label} · schema and data</summary>
          <div className="cb-flow-pair">
            <Source name={extra.stage + ".ts"} source={extra.source} />
            <DatabaseOutput stage={extra.stage} />
          </div>
        </details>
      )}
    </>
  );
}

export function RelationsGuide({
  target,
  onRead,
}: {
  target: string;
  onRead: (slug: string) => void;
}) {
  const article = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const panel = article.current;
    if (!target || !panel) return;
    const sections = Array.from(panel.children);
    onRead(target);
    const update = () => {
      const panelTop = panel.getBoundingClientRect().top;
      if (panelTop > 100 && getComputedStyle(panel).overflowY !== "auto") return;
      const top = Math.max(100, panelTop + 40);
      const visible = sections.find((section) => section.getBoundingClientRect().bottom > top);
      if (visible) onRead(visible.id.slice("relation-".length));
    };
    panel.addEventListener("scroll", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      panel.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update);
    };
  }, [target, onRead]);

  return (
    <article
      ref={article}
      className="cb-lab cb-relations cb-guide-copy cb-guide-chapters"
      data-lib="shape"
      aria-label={schemaRelations.title}
    >
      {schemaRelations.items.map((step, i) => (
        <section
          id={"relation-" + step.id.toLowerCase()}
          key={step.id}
          aria-labelledby={"step-" + step.id}
        >
          <h2 id={"step-" + step.id}>
            <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            {step.title}
          </h2>
          <ExampleNote>{step.note}</ExampleNote>
          <ExampleBody id={step.id} />
          <a className="cb-back-menu" href="#advanced">
            Back to examples menu
          </a>
        </section>
      ))}
    </article>
  );
}
