import { createCogsState, createPluginContext } from "cogsbox-state";

const { createPlugin } = createPluginContext();
const bookmarks = createPlugin("bookmarks").methods(({ object }) => ({
  pinned: object((field) => {
    field.watchPluginMeta("pin");
    return Boolean(field.getFieldMetaData()?.pinned);
  }),
  pin: object((field, pinned: boolean) => {
    field.setFieldMetaData({ pinned });
    field.notifyPluginMeta("pin");
  }),
}));

const { useCogsState } = createCogsState(
  { links: [{ name: "Docs" }, { name: "Blog" }] },
  { plugins: [bookmarks] },
);

export default function Metadata() {
  const links = useCogsState("links");
  return (
    <>
      {links.$list((link) => (
        <button aria-pressed={link.$pinned()} onClick={() => link.$pin(!link.$pinned())}>
          {link.name.$get()} · {link.$pinned() ? "Pinned" : "Pin"}
        </button>
      ))}
      <strong>Stored records</strong>
      <pre>{JSON.stringify(links.$get(), null, 2)}</pre>
    </>
  );
}
