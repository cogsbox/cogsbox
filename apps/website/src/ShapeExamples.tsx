import { useState } from "react";
import { createSchema, s, schema } from "cogsbox-shape";
import { z } from "zod";
import { Icon } from "./Icons";

const contact = createSchema(
  schema({
    _tableName: "contacts",
    isArchived: s
      .sqlite({ type: "int" })
      .client(() => z.boolean())
      .transform({
        toClient: (n) => n === 1,
        toDb: (flag) => (flag ? 1 : 0),
      }),
  }),
);
const { serverSchema } = createSchema(
  schema({
    _tableName: "contacts",
    email: s.sqlite({ type: "varchar", length: 255 }).server(({ sql }) => sql.email()),
  }),
);
const inventory = {
  int: createSchema(schema({ _tableName: "products", stock: s.sqlite({ type: "int" }) })),
  text: createSchema(schema({ _tableName: "products", stock: s.sqlite({ type: "text" }) })),
};
export type Column = keyof typeof inventory;
type StockTypes = {
  [K in Column]: z.infer<(typeof inventory)[K]["clientSchema"]>["stock"];
};
const sampleStock: StockTypes = { int: 10, text: "10" };

export function Transforms() {
  const [archived, setArchived] = useState(() => contact.toClient({ isArchived: 1 }).isArchived);
  const row = contact.toDb({ isArchived: archived });
  return (
    <>
      <div className="cb-row">
        Archived
        <button
          className="cb-toggle"
          role="switch"
          aria-label="Archived"
          aria-checked={archived}
          onClick={() => setArchived(!archived)}
        />
      </div>
      <div className="cb-flow cb-transform" aria-live="polite">
        <div className="cb-value">
          React<output key={String(archived)}>{String(archived)}</output>
        </div>
        <Icon name="right" />
        <div className="cb-value">
          SQLite<output key={row.isArchived}>{row.isArchived}</output>
        </div>
      </div>
    </>
  );
}

export function Email() {
  const [email, setEmail] = useState("sam@example.com");
  const valid = serverSchema.safeParse({ email }).success;
  return (
    <>
      <div className="cb-formrow">
        <input
          className="cb-text"
          type="email"
          aria-label="Contact email"
          aria-invalid={!valid}
          maxLength={80}
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="cb-choice" onClick={() => setEmail(valid ? "sam@" : "sam@example.com")}>
          {valid ? "Try invalid" : "Fix email"}
        </button>
      </div>
      <div className={valid ? "cb-good" : "cb-error"} role="status">
        {valid ? "✓ Valid email address" : "Enter a valid email address."}
      </div>
    </>
  );
}

export function Inference({ column, select }: { column: Column; select: (value: Column) => void }) {
  const product = inventory[column].clientSchema.parse({
    stock: sampleStock[column],
  });
  return (
    <>
      <div className="cb-row">
        SQL column
        <div className="cb-controls">
          {(["int", "text"] as const).map((type) => (
            <button
              key={type}
              className="cb-choice"
              aria-pressed={type === column}
              onClick={() => select(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>
      <div className="cb-value">
        Product<output>{"{ stock: " + typeof product.stock + " }"}</output>
      </div>
    </>
  );
}
