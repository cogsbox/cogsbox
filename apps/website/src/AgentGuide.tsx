import { useState } from "react";
import { z } from "zod";
import { createCogsState } from "cogsbox-state";
import { Icon, Loupe } from "./Icons";
import { ComparisonMark, RuleArt } from "./Illustrations";
import { Code } from "./Code";
import { names, libraries, examples, type Library } from "./catalog";

export function AgentGuide() {
  const [lib, setLib] = useState<Library>("shape");
  const shape = lib === "shape";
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
            <p aria-hidden={!shape}>
              Ask a coding agent to add an “Archived” checkbox to a contact’s profile. React needs a
              boolean, but SQLite stores an integer. Which number should it save?
            </p>
            <p aria-hidden={shape}>
              Ask a coding agent to add a profile bio. Give it a 60-character limit, show a live
              count and flag anything over the limit.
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
            {libraries.map((id) => (
              <button key={id} data-lib={id} aria-pressed={lib === id} onClick={() => setLib(id)}>
                <Icon name={id} size={17} />
                {names[id]}
              </button>
            ))}
          </div>
          <span className="cb-guidehint">
            {shape ? "Select a file to highlight its rule." : "Try editing the bio below."}
          </span>
        </div>
        <div className="cb-guide-panels">
          <div className="cb-explainer" inert={!shape}>
            <FieldRules />
          </div>
          <div className="cb-explainer" inert={shape}>
            <AgentDecisions />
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
  const source = examples.shape[0]!.code;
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
      <section className="cb-benefits" aria-labelledby="agent-request">
        <div className="cb-smallcap">
          <Icon name="spark" size={16} />
          Next request for the agent
        </div>
        <h3 id="agent-request">“Let me archive several contacts at once.”</h3>
        <div className="cb-benefit-grid">
          <div>
            <RuleArt kind="selection" />
            <h4>Keep selection local</h4>
            <p>
              The agent can mark <code>isSelected</code> as client-only with{" "}
              <code>s.client(false)</code>. Shape leaves it out of database writes, so there’s no
              need for a helper to strip it out.
            </p>
          </div>
          <div>
            <RuleArt kind="roundtrip" />
            <h4>Reuse the archive rule</h4>
            <p>
              The agent sets <code>isArchived</code> to <code>true</code> on each selected contact.
              Shape’s existing <code>toDb</code> converts it to <code>1</code> for both single and
              bulk edits.
            </p>
          </div>
          <div>
            <RuleArt kind="lookup" />
            <h4>Test what changed</h4>
            <p>
              With one conversion to maintain, the agent can focus the new test on the feature.
              Select two of three contacts, archive them, then reload. Only those two should be
              archived.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

const bioLimit = 60;
const { useCogsState } = createCogsState(
  { profile: { bio: "Designer, cyclist and collector of old film cameras." } },
  {
    validation: {
      zodSchemaV4: z.object({
        bio: z.string().max(bioLimit, `Keep your bio to ${bioLimit} characters or fewer.`),
      }),
      onChange: "error",
    },
  },
);

const decisions = [
  ["Input", "Where does the draft live?", "Who handles edits?"],
  ["Validation", "When does it run?", "Where do errors go?"],
  ["Counter", "Store the count?", "When does it update?"],
] as const;

function DecisionTree() {
  return (
    <div className="cb-decisions">
      <div className="cb-forks">
        <code>bio</code>
        <svg aria-hidden="true" viewBox="0 0 80 300" preserveAspectRatio="none">
          <path d="M0 150H80 M0 150C56 150 24 50 80 50 M0 150C56 150 24 250 80 250" />
        </svg>
        {decisions.map(([label, first, second]) => (
          <div key={label} className="cb-fork">
            <b>{label}</b>
            <svg aria-hidden="true" viewBox="0 0 80 100" preserveAspectRatio="none">
              <path d="M0 50C40 50 40 25 80 25 M0 50C40 50 40 75 80 75" />
            </svg>
            <span>{first}</span>
            <span>{second}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BioExample() {
  const { bio } = useCogsState("profile");
  const remaining = bio.$derive((value) => bioLimit - value.$get().length);
  return bio.$formElement(
    (field) => (
      <div
        className="cb-bio"
        data-level={field.hasErrors ? "error" : remaining <= 10 ? "warning" : "normal"}
      >
        <div className="cb-bio-title">
          <label htmlFor="agent-bio">Profile bio</label>
          <output htmlFor="agent-bio">
            {Math.abs(remaining)} {remaining < 0 ? "over" : "left"}
          </output>
        </div>
        <textarea
          {...field.$inputProps}
          id="agent-bio"
          rows={2}
          aria-describedby="bio-feedback"
          aria-invalid={field.hasErrors}
        />
        <div id="bio-feedback" role="status">
          {field.message ||
            (remaining === 0
              ? "Character limit reached."
              : remaining <= 10
                ? "Almost at the limit."
                : `Up to ${bioLimit} characters.`)}
        </div>
      </div>
    ),
    { debounceTime: 0 },
  );
}

function AgentDecisions() {
  return (
    <>
      <div className="cb-twocol">
        <div className="cb-four">
          <div className="cb-rule-head">
            <ComparisonMark kind="cross" />
            <h3>One field, many decisions</h3>
            <p>
              Without a pattern to follow, an agent can add a draft, an error store and a separate
              counter. Every edit has to keep all three in sync.
            </p>
          </div>
          <DecisionTree />
        </div>
        <div className="cb-one">
          <div className="cb-rule-head">
            <ComparisonMark kind="tick" />
            <h3>A pit of success for AI agents</h3>
            <p>
              State gives the agent a starting point for all three tasks. The same field provides
              the input binding, the validation result and the text to count.
            </p>
          </div>
          <div className="cb-field-path">
            <div className="cb-field-title">
              <Icon name="state" size={17} />
              profile.bio
            </div>
            <ol>
              <li>
                <code>bio.$formElement</code>
                <span>
                  Bind the text area with <code>field.$inputProps</code>.
                </span>
              </li>
              <li>
                <code>field.message</code>
                <span>Show the error from the configured validation rule.</span>
              </li>
              <li>
                <code>bio.$derive</code>
                <span>Calculate characters left whenever the text changes.</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
      <section className="cb-benefits cb-bio-request" aria-labelledby="state-request">
        <div>
          <div className="cb-smallcap">
            <Icon name="spark" size={16} />
            Next request for the agent
          </div>
          <h3 id="state-request">“Warn me when I have 10 characters left.”</h3>
          <p>
            The agent can use the existing count to decide when to show the warning. There’s no
            extra flag to reset when someone deletes text.
          </p>
        </div>
        <BioExample />
      </section>
    </>
  );
}
