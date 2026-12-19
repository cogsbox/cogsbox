import { createCogsState, createPluginContext } from "cogsbox-state";

const { createPlugin } = createPluginContext();
const text = createPlugin("text").methods(({ primitive }) => ({
  slugify: primitive((field) => {
    const slug = String(field.$get())
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    field.$update(slug);
  }),
}));

const { useCogsState } = createCogsState(
  { article: { slug: "Shape & State!" } },
  { plugins: [text] },
);

export default function Methods() {
  const { slug } = useCogsState("article");
  return (
    <>
      <label>
        Page slug
        <input value={slug.$get()} onChange={(e) => slug.$update(e.target.value)} />
      </label>
      <button onClick={() => slug.$slugify()}>Format URL</button>
      <code>/articles/{slug.$get()}</code>
    </>
  );
}
