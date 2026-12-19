import { useLayoutEffect, useRef } from "react";

// Count commits without setting React state, which would itself cause another render.
export function Readout({ field, value }: { field: string; value: string | boolean }) {
  const renders = useRef(0);
  const counter = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  useLayoutEffect(() => {
    const node = counter.current!;
    node.textContent = String(++renders.current);
    const changed = previous.current !== value;
    previous.current = value;
    if (changed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node
        .closest("section")
        ?.animate([{ backgroundColor: "#ffd4b6" }, { backgroundColor: "#ffffff" }], {
          duration: 650,
        });
    }
  });
  return (
    <section className="cb-readout">
      <div>
        <code>{field}.$get()</code>
        <small>
          Renders <span ref={counter} aria-label={field + " renders"} />
        </small>
      </div>
      <strong>{field === "email" ? value || "No email yet" : value ? "Active" : "Inactive"}</strong>
    </section>
  );
}
