export const libraries = ["shape", "state"] as const;
export type Library = (typeof libraries)[number];
export const names = { shape: "Shape", state: "State" };
export const descriptions = {
  shape:
    "Define SQL columns, validation rules and TypeScript types in one schema.",
  state:
    "Update nested React state and re-render only the components that read it.",
};
export const examples = {
  shape: [
    {
      label: "Client transforms",
      title: "Store a boolean as an integer",
      note: "Toggle the switch to see how the same value looks in React and SQLite.",
      file: "contact.ts",
      code: `isArchived: s
  .sqlite({ type: "int" })
  .client(() => z.boolean())
  .transform({
    toClient: n => n === 1,
    toDb: flag => flag ? 1 : 0
  })`,
    },
    {
      label: "Server validation",
      title: "Check an email before saving",
      note: "Try the server validation rule here. Your email stays in this browser.",
      file: "contact.ts",
      code: `email: s
  .sqlite({ type: "varchar", length: 255 })
  .server(({ sql }) => sql.email())

const result = serverSchema.safeParse({ email })`,
    },
    {
      label: "Type inference",
      title: "Infer the client type",
      note: "Change the SQL column and see the TypeScript type inferred from the schema.",
      file: "types.ts",
      code: `const fields = schema({
  _tableName: "products",
  stock: s.sqlite({ type: "int" })
})
const { clientSchema } = createSchema(fields)
type Product = z.infer<typeof clientSchema>`,
    },
  ],
  state: [
    {
      label: "Nested updates",
      title: "Update a nested counter",
      note: "Change the count. Only the counter re-renders.",
      file: "counter.tsx",
      code: `const user = useCogsState("user")
const count = user.stats.counter

<button onClick={() => count.$update(n => n + 1)}>
  {count.$get()}
</button>`,
    },
    {
      label: "Form bindings",
      title: "Edit one field at a time",
      note: "Each field has its own render boundary. Watch the counts as you type.",
      file: "profile.tsx",
      code: `const form = useCogsState("form")

form.name.$formElement(
  ({ $inputProps }) => (
    <input {...$inputProps} />
  )
)`,
    },
    {
      label: "Reactive lists",
      title: "Toggle stock on a single row",
      note: "Sort by price, then change stock. Only the edited row needs to re-render.",
      file: "products.tsx",
      code: `shop.products
  .$sort((a, b) => a.price - b.price)
  .$list(({ inStock }) => (
    <button onClick={() => inStock.$toggle()}>
      {inStock.$get() ? "In stock" : "Sold out"}
    </button>
  ))`,
    },
  ],
};
