import { useState } from "react";
import { createCogsState } from "cogsbox-state";
import { Icon, Loupe } from "./Icons";
import { ComparisonMark, RuleArt, Tote } from "./Illustrations";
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
              Ask a coding agent to add quantity controls to a cart. A tote costs $25 and shipping
              is free at $75. What happens when you add a third bag?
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
            {shape
              ? "Select a file to highlight its rule."
              : "Try changing the quantity in either bag."}
          </span>
        </div>
        <div className="cb-guide-panels">
          <div className="cb-explainer" inert={!shape}>
            <FieldRules />
          </div>
          <div className="cb-explainer" inert={shape}>
            <CartComparison />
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

const previousQuantity = 2;
const price = 25;
const freeShippingAt = 75;
const shippingGap = (subtotal: number) => Math.max(0, freeShippingAt - subtotal);

// The customer just added a third tote. The local summary and banner still have values for two.
const { useCogsState } = createCogsState({ cart: { quantity: 3 } });

function CartItem({ quantity, adjust }: { quantity: number; adjust: (change: number) => void }) {
  return (
    <div className="cb-bag-item">
      <Tote />
      <div>
        <b>Canvas tote</b>
        <span>${price} each</span>
      </div>
      <div className="cb-bag-stepper">
        <button aria-label="Remove one tote" disabled={quantity <= 1} onClick={() => adjust(-1)}>
          −
        </button>
        <output aria-label="Tote quantity">{quantity}</output>
        <button aria-label="Add one tote" onClick={() => adjust(1)}>
          +
        </button>
      </div>
    </div>
  );
}

function Summary({ subtotal }: { subtotal: number }) {
  return (
    <div className="cb-bag-total" aria-live="polite">
      Subtotal <b>${subtotal}</b>
    </div>
  );
}

function Shipping({ gap }: { gap: number }) {
  return (
    <div className="cb-bag-shipping" aria-live="polite">
      <span>{gap ? "$" + gap + " to free shipping" : "Free shipping"}</span>
      <div aria-hidden="true">
        <i style={{ width: (1 - gap / freeShippingAt) * 100 + "%" }} />
      </div>
    </div>
  );
}

function LocalSummary() {
  const [subtotal] = useState(previousQuantity * price);
  return <Summary subtotal={subtotal} />;
}

function LocalShipping() {
  const [gap] = useState(shippingGap(previousQuantity * price));
  return <Shipping gap={gap} />;
}

function SharedSummary() {
  const { quantity } = useCogsState("cart");
  return <Summary subtotal={quantity.$get() * price} />;
}

function SharedShipping() {
  const { quantity } = useCogsState("cart");
  return <Shipping gap={shippingGap(quantity.$get() * price)} />;
}

function CartSource({ shared, count }: { shared: boolean; count: number }) {
  return (
    <>
      <svg
        className="cb-bag-lines"
        viewBox="0 0 100 160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={
            shared
              ? "M0 35 C55 35 45 90 100 90 M0 90H100 M0 135 C55 135 45 90 100 90"
              : "M0 35H100 M0 90H100 M0 135H100"
          }
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {shared ? (
        <div className="cb-bag-store">
          <b>cart.quantity</b>
          <code>quantity.$get()</code>
          <output aria-label="Shared quantity">{count}</output>
        </div>
      ) : (
        <>
          <div className="cb-bag-file">
            <b>CartItem.tsx</b>
            <code>
              useState(
              <wbr />
              item.qty)
            </code>
          </div>
          <div className="cb-bag-file">
            <b>Summary.tsx</b>
            <code>
              useState(
              <wbr />
              qty * 25)
            </code>
          </div>
          <div className="cb-bag-file">
            <b>Shipping.tsx</b>
            <code>
              useState(
              <wbr />
              75 - subtotal)
            </code>
          </div>
        </>
      )}
    </>
  );
}

function CartComparison() {
  const { quantity } = useCogsState("cart");
  const [localQuantity, setLocalQuantity] = useState(3);
  const current = quantity.$get();

  // Apply the same click to both carts to compare how the other components respond.
  function adjust(change: number) {
    setLocalQuantity((value) => value + change);
    quantity.$update((value) => value + change);
  }

  return (
    <>
      <div className="cb-twocol">
        {[false, true].map((shared) => {
          const count = shared ? current : localQuantity;
          return (
            <section
              className={shared ? "cb-one" : "cb-four"}
              key={String(shared)}
              aria-label={shared ? "Shared state" : "Separate copies"}
            >
              <div className="cb-rule-head">
                <ComparisonMark kind={shared ? "tick" : "cross"} />
                <h3>{shared ? "One shared cart" : "State scattered across files"}</h3>
                {shared ? (
                  <p>
                    <strong>All three components read the same quantity.</strong> The agent can
                    calculate the subtotal and shipping without storing either value.
                  </p>
                ) : (
                  <p>
                    <strong>Each component stores its own value.</strong> The agent wired up the
                    quantity control, but the subtotal and shipping still reflect the original two
                    bags.
                  </p>
                )}
              </div>
              <div className="cb-shop">
                <div className="cb-bag-diagram">
                  <div className="cb-bag" data-stale={!shared && count !== previousQuantity}>
                    <div className="cb-bag-title">
                      <svg
                        width="16"
                        height="17"
                        aria-hidden="true"
                        viewBox="0 0 20 21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h14l1 13H2L3 6Z M7 9V5a3 3 0 0 1 6 0v4" />
                      </svg>
                      Your bag
                    </div>
                    <CartItem quantity={count} adjust={adjust} />
                    {shared ? <SharedSummary /> : <LocalSummary />}
                    {shared ? <SharedShipping /> : <LocalShipping />}
                  </div>
                  <CartSource shared={shared} count={count} />
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <section className="cb-benefits" aria-labelledby="state-request">
        <div className="cb-smallcap">
          <Icon name="spark" size={16} />
          Next request for the agent
        </div>
        <h3 id="state-request">“Show how much more I need for free shipping.”</h3>
        <div className="cb-benefit-grid">
          <div>
            <RuleArt kind="selection" />
            <h4>Read the cart</h4>
            <p>
              The agent can read <code>quantity.$get()</code> in the shipping banner. State tracks
              that read, so the banner reacts when the shopper changes the quantity.
            </p>
          </div>
          <div>
            <RuleArt kind="shipping" />
            <h4>Calculate the gap</h4>
            <p>
              At two bags, the subtotal is $50. The banner can subtract that from $75 as it renders.
              There’s no extra <code>remaining</code> value to keep in sync.
            </p>
          </div>
          <div>
            <RuleArt kind="lookup" />
            <h4>Check the threshold</h4>
            <p>
              Switch between two and three bags. The same click that takes the subtotal to $75
              should change “$25 to go” to “Free shipping”.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
