import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({ tags: ["Design"] });

export default function Tags() {
  const tags = useCogsState("tags");
  return (
    <>
      <div>
        {["Design", "Code", "Research"].map((tag) => (
          <button
            key={tag}
            aria-pressed={tags.$get().includes(tag)}
            onClick={() => tags.$toggleByValue(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
      <pre>{JSON.stringify(tags.$get())}</pre>
      <button disabled={!tags.$get().length} onClick={() => tags.$update([])}>
        Clear tags
      </button>
    </>
  );
}
