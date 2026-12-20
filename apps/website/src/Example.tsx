import { useState } from "react";
import { PluginRunner } from "cogsbox-state";
import {
  groups,
  steps,
  libraries,
  names,
  type Library,
  type StepId,
  type StateStep,
} from "./catalog";
import { Icon } from "./Icons";
import { CodeTabs } from "./CodeTabs";
import { ExampleNote } from "./ExampleNote";
import { WalkthroughCode } from "./WalkthroughCode";
import { SqlCode } from "./SqlCode";
import { DirectoryDemo } from "./DirectoryDemo";
import { FeatureDemo } from "./FeatureDemo";
import { clientFiles, generated, type SchemaStep } from "./walkthrough";
import { ContactRelation } from "./ContactRelation";
import { client, row } from "./example/conversions";
import { results as emailChecks } from "./example/checkEmail";
import schemaSource from "./example/schema.ts?raw";
import checkEmailSource from "./example/checkEmail.ts?raw";

function ShapeDiagram({ step }: { step: SchemaStep }) {
  const {
    source,
    match,
    types: [clientType, databaseType],
    sql,
    defaults,
  } = generated(step);
  const changed =
    step === "fields" ? /selected/ : step === "transforms" ? /active.*(boolean|false)/ : undefined;
  const file = step === "fields" ? "fields.ts" : "schema.ts";
  return (
    <div className="cb-diagram" data-lib="shape">
      <section className="cb-code cb-definition" aria-label="Contact schema">
        <h3>
          <Icon name="shape" size={20} />
          Schema <small>{file}</small>
        </h3>
        <WalkthroughCode file={file} source={source} match={match} />
      </section>
      <div className="cb-outputs">
        <section>
          <h3>
            <b>TS</b>Inferred types
          </h3>
          <div className="cb-types">
            <WalkthroughCode file="Client type" source={clientType!} match={changed} />
            <WalkthroughCode
              file="Database type"
              source={databaseType!}
              match={step === "fields" ? /source/ : undefined}
            />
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

function SchemaValidation() {
  return (
    <div className="cb-diagram" data-lib="shape">
      <section className="cb-code cb-definition" aria-label="Contact schema">
        <h3>
          <Icon name="shape" size={20} />
          Schema <small>schema.ts</small>
        </h3>
        <WalkthroughCode file="schema.ts" source={schemaSource} match={/z\.email\(/} />
      </section>
      <div className="cb-outputs">
        <section>
          <h3>Check two addresses</h3>
          <WalkthroughCode file="checkEmail.ts" source={checkEmailSource} match={/safeParse/} />
        </section>
        <section>
          <h3>Validation results</h3>
          <WalkthroughCode
            file="Validation results"
            source={JSON.stringify(emailChecks, null, 2)}
          />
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

function StateExample({ step }: { step: StateStep }) {
  return (
    <div className="cb-state-example">
      <CodeTabs
        key={step.id}
        files={clientFiles(step)}
        initial={step.id === "integration" ? 1 : undefined}
      />
      <section className="cb-live" aria-label="Live example">
        <h3>
          <Icon name="client" size={20} />
          Live example
        </h3>
        {step.group === "state" ? (
          <DirectoryDemo step={step.id} />
        ) : (
          <PluginRunner>
            <FeatureDemo step={step.id} key={step.id} />
          </PluginRunner>
        )}
      </section>
    </div>
  );
}

type FeatureProps = { step: StepId; choose: (step: StepId) => void };

export function Example({ step, choose }: FeatureProps) {
  const current = steps.find(({ id }) => id === step)!;
  return (
    <div className="cb-builder" data-lib={current.group === "shape" ? "shape" : "state"}>
      <h2 id="examples-title">Explore Shape and State</h2>
      <p className="cb-walkthrough-intro">
        We’ll use a contact directory to show where each library fits. Shape describes what the
        database stores. State lets you edit contacts in React. Together, they let the form use the
        same field definitions as the database.
      </p>
      <div className="cb-work">
        <nav id="contact-steps" aria-label="Contact walkthrough">
          {groups.map(({ id, title: groupTitle }) => (
            <div key={id} className="cb-menu" data-lib={id}>
              <h3>
                <Icon name={id === "both" ? "shape" : id} size={22} />
                {groupTitle}
              </h3>
              {steps.map(
                ({ id: stepId, title, group }, i) =>
                  group === id && (
                    <button
                      key={stepId}
                      data-step={stepId}
                      onClick={() => choose(stepId)}
                      aria-current={step === stepId ? "step" : undefined}
                    >
                      <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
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
          {current.group !== "shape" ? (
            <StateExample step={current} />
          ) : current.id === "schema-validation" ? (
            <SchemaValidation />
          ) : current.id === "relations" || current.id === "query" ? (
            <ContactRelation step={current.id} />
          ) : (
            <ShapeDiagram step={current.id} />
          )}
          {step === "transforms" && <TransformResults />}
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
      <p>
        You can install either library on its own. Install both to use your schema’s defaults and
        validation rules in a React form. Both packages are experimental.
      </p>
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
