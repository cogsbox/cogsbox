import { useState } from "react";
import { PluginRunner } from "cogsbox-state";
import { groups, steps, libraries, names, type Library } from "./catalog";
import { Icon } from "./Icons";
import { CodeTabs } from "./CodeTabs";
import { ExampleNote } from "./ExampleNote";
import { WalkthroughCode } from "./WalkthroughCode";
import { SqlCode } from "./SqlCode";
import { DirectoryDemo } from "./DirectoryDemo";
import { FeatureDemo } from "./FeatureDemo";
import { clientFiles, generated, schemaAt } from "./walkthrough";
import { client, row } from "./example/conversions";

function ShapeDiagram({ step }: { step: number }) {
  const schema = schemaAt(step);
  const {
    types: [clientType, databaseType],
    sql,
    defaults,
  } = generated(step);
  const changed = step === 2 ? /active.*(boolean|false)/ : undefined;
  return (
    <div className="cb-diagram" data-lib="shape">
      <section className="cb-code cb-definition" aria-label="Contact schema">
        <h3>
          <Icon name="shape" size={20} />
          Schema <small>schema.ts</small>
        </h3>
        <WalkthroughCode file="schema.ts" source={schema.source} match={schema.match} />
      </section>
      <div className="cb-outputs">
        <section>
          <h3>
            <b>TS</b>Inferred types
          </h3>
          <div className="cb-types">
            <WalkthroughCode file="Client type" source={clientType!} match={changed} />
            <WalkthroughCode file="Database type" source={databaseType!} />
          </div>
        </section>
        <section>
          <h3>
            <Icon name="database" size={17} />
            Generated SQL
          </h3>
          <SqlCode file="SQLite" source={sql} />
        </section>
        <section>
          <h3>
            <Icon name="code" size={17} />
            Client defaults
          </h3>
          <WalkthroughCode file="Defaults" source={defaults} match={changed} />
        </section>
      </div>
    </div>
  );
}

function TransformResults() {
  return (
    <section className="cb-conversions" aria-label="Active field conversions">
      <div>
        <b>Read</b>
        <code>1</code>
        <Icon name="right" />
        <code>toClient</code>
        <Icon name="right" />
        <strong>{String(client.active)}</strong>
      </div>
      <div>
        <b>Write</b>
        <code>false</code>
        <Icon name="right" />
        <code>toDb</code>
        <Icon name="right" />
        <strong>{row.active}</strong>
      </div>
    </section>
  );
}

function StateExample({ step }: { step: number }) {
  return (
    <div className="cb-state-example">
      <CodeTabs key={step} files={clientFiles(step)} initial={step === 7 ? 1 : undefined} />
      <section className="cb-live" aria-label="Live example">
        <h3>
          <Icon name="client" size={20} />
          Live example
        </h3>
        {step < 7 ? (
          <DirectoryDemo step={step} />
        ) : (
          <PluginRunner>
            <FeatureDemo step={step} key={step} />
          </PluginRunner>
        )}
      </section>
    </div>
  );
}

type FeatureProps = { step: number; choose: (step: number) => void };

export function Example({ step, choose }: FeatureProps) {
  const current = steps[step - 1]!;
  return (
    <div className="cb-builder" data-lib={step >= 3 ? "state" : "shape"}>
      <h2 id="examples-title">Explore Shape and State</h2>
      <div className="cb-work">
        <nav id="contact-steps" aria-label="Contact walkthrough">
          {groups.map(({ id, title: groupTitle }) => (
            <div key={id} className="cb-menu" data-lib={id}>
              <h3>
                <Icon name={id === "both" ? "shape" : id} size={22} />
                {groupTitle}
              </h3>
              {steps.map(
                ({ title, group }, i) =>
                  group === id && (
                    <button
                      key={title}
                      onClick={() => choose(i + 1)}
                      aria-current={step === i + 1 ? "step" : undefined}
                    >
                      <span aria-hidden="true">0{i + 1}</span>
                      {title}
                      <Icon name="right" />
                    </button>
                  ),
              )}
            </div>
          ))}
        </nav>
        <div className="cb-lab">
          <header className="cb-instruction" aria-live="polite">
            <h3>{current.heading}</h3>
            <ExampleNote>{current.note}</ExampleNote>
          </header>
          {step < 3 ? <ShapeDiagram step={step} /> : <StateExample step={step} />}
          {step === 2 && <TransformResults />}
        </div>
      </div>
    </div>
  );
}

export function Installer({ close }: { close: () => void }) {
  const [manager, setManager] = useState("npm");
  return (
    <div className="cb-installer">
      <div className="cb-row">
        <h2 id="install-title">Install Cogsbox</h2>
        <button aria-label="Close installation" onClick={close}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <p>Choose a package manager, then copy the command for the library you need.</p>
      <div className="cb-controls" role="group" aria-label="Package manager">
        {["npm", "pnpm", "yarn"].map((name) => (
          <button
            key={name}
            className="cb-choice"
            aria-pressed={manager === name}
            onClick={() => setManager(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {libraries.map((lib) => (
        <Command
          key={manager + lib}
          library={lib}
          command={
            manager +
            (manager === "npm" ? " install " : " add ") +
            "cogsbox-" +
            lib +
            (lib === "shape" ? " zod@4" : "")
          }
        />
      ))}
    </div>
  );
}

function Command({ library, command }: { library: Library; command: string }) {
  const [status, setStatus] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("Copied");
    } catch {
      setStatus("Select and copy manually");
    }
  }
  return (
    <div className="cb-command">
      <code>{command}</code>
      <button onClick={copy} aria-label={status + " install command for " + names[library]}>
        <Icon name={status === "Copied" ? "tick" : "copy"} />
        {status}
      </button>
    </div>
  );
}
