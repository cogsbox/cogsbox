import { useEffect, useRef } from "react";
import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  user: { stats: { counter: 4 } },
  form: { name: "Ari", surname: "Bell" },
  shop: {
    products: [
      { name: "Keyboard", price: 75, inStock: false },
      { name: "Dune", price: 20, inStock: true },
      { name: "Headphones", price: 150, inStock: true },
    ],
  },
});

// Count committed renders without scheduling a render to display the count.
function Renders({ short = false }: { short?: boolean }) {
  const count = useRef(0);
  const output = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!output.current) return;
    const n = ++count.current;
    output.current.textContent = short
      ? String(n)
      : n === 1
        ? "1 render"
        : n + " renders";
  });
  return (
    <span
      ref={output}
      className={short ? "cb-num" : "cb-tag"}
      aria-live="polite"
    >
      {short ? "1" : "1 render"}
    </span>
  );
}

export function Nested() {
  return <Counter parent={<Renders short />} />;
}

function Counter({ parent }: { parent: React.ReactNode }) {
  const user = useCogsState("user");
  const count = user.stats.counter;
  return (
    <>
      <div className="cb-row cb-count">
        <span>user.stats.counter</span>
        <div className="cb-controls">
          <button
            aria-label="Decrease counter"
            onClick={() => count.$update((n) => n - 1)}
          >
            −
          </button>
          <output aria-live="polite">{count.$get()}</output>
          <button
            data-act="plus"
            aria-label="Increase counter"
            onClick={() => count.$update((n) => n + 1)}
          >
            +
          </button>
        </div>
      </div>
      <div className="cb-flow">
        <div className="cb-value">Parent renders{parent}</div>
        <div className="cb-value">
          Counter renders
          <Renders short />
        </div>
      </div>
    </>
  );
}

export function Form() {
  const form = useCogsState("form");
  return (
    <>
      {(["name", "surname"] as const).map((key) => (
        <div key={key}>
          {form[key].$formElement(({ $inputProps }) => (
            <label className="cb-formrow">
              <input
                {...$inputProps}
                className="cb-text"
                aria-label={key === "name" ? "First name" : "Surname"}
                autoComplete="off"
                maxLength={40}
              />
              <Renders />
            </label>
          ))}
        </div>
      ))}
    </>
  );
}

export function Products({
  ascending,
  reverse,
}: {
  ascending: boolean;
  reverse: () => void;
}) {
  const shop = useCogsState("shop");
  return (
    <div>
      <button
        className="cb-choice"
        aria-label="Reverse price order"
        onClick={reverse}
      >
        Price {ascending ? "↑" : "↓"}
      </button>
      {shop.products
        .$sort((a, b) => (ascending ? a.price - b.price : b.price - a.price))
        .$list((product) => {
          const name = product.name.$get();
          const stock = product.inStock;
          return (
            <div className="cb-stock cb-row">
              <span>
                {name} · ${product.price.$get()}
              </span>
              <Renders />
              <button
                aria-pressed={stock.$get()}
                aria-label={"In stock for " + name}
                onClick={() => stock.$toggle()}
              >
                {stock.$get() ? "In stock" : "Sold out"}
              </button>
            </div>
          );
        })}
    </div>
  );
}
