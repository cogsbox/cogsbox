// Keep short records on one line so the relationship is visible beside its query.
export function formatResult(value: unknown, indent = ""): string {
  const compact = JSON.stringify(value, null, 2).replace(/\n */g, " ");
  if (value === null || typeof value !== "object" || compact.length <= 52) return compact;
  const array = Array.isArray(value);
  const next = indent + "  ";
  const lines = Object.entries(value).map(
    ([key, child]) => next + (array ? "" : JSON.stringify(key) + ": ") + formatResult(child, next),
  );
  return (array ? "[" : "{") + "\n" + lines.join(",\n") + "\n" + indent + (array ? "]" : "}");
}
