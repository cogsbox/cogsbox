import { useLayoutEffect, useRef } from "react";
import { highlight } from "./Code";
type Props = { file: string; source: string; match?: RegExp; revealMatch?: boolean | RegExp };

export function WalkthroughCode({ file, source, match, revealMatch }: Props) {
  const pane = useRef<HTMLPreElement>(null);
  const previous = useRef<{ file: string; positions: Map<string, number> } | null>(null);
  const seen = new Map<string, number>();
  const lines = source
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const n = (seen.get(line) ?? 0) + 1;
      seen.set(line, n);
      return { line, key: line + ":" + n };
    });

  useLayoutEffect(() => {
    if (!revealMatch || !match) return;
    const pre = pane.current!;
    const marked = Array.from(pre.querySelectorAll<HTMLElement>('[data-focus="true"]'));
    const first =
      revealMatch instanceof RegExp
        ? (marked.find((line) => revealMatch.test(line.textContent ?? "")) ?? marked[0])
        : marked[0];
    if (first) pre.scrollTop = Math.max(0, first.offsetTop - 38);
  }, [file, match, revealMatch, source]);

  useLayoutEffect(() => {
    const before = previous.current;
    const rows = [...pane.current!.querySelectorAll<HTMLElement>("[data-row]")];
    const positions = new Map(rows.map((row) => [row.dataset.row!, row.offsetTop]));
    previous.current = { file, positions };
    if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations: Animation[] = [];
    let order = 0;
    for (const row of rows) {
      const top = before.file === file ? before.positions.get(row.dataset.row!) : undefined;
      if (top === row.offsetTop) continue;
      const added = top === undefined;
      animations.push(
        row.animate(
          [
            added
              ? { opacity: 0, transform: "translateX(14px)" }
              : { transform: "translateY(" + (top - row.offsetTop) + "px)" },
            { opacity: 1, transform: "translate(0,0)" },
          ],
          {
            duration: 300,
            delay: added ? Math.min(order++, 10) * 18 : 0,
            easing: "ease-out",
            fill: "backwards",
          },
        ),
      );
    }
    return () => animations.forEach((animation) => animation.cancel());
  }, [file, source]);

  return (
    <pre ref={pane} aria-label={file}>
      {lines.map(({ line, key }, i) => (
        <span
          key={key}
          data-row={key}
          data-line={i + 1}
          className="cb-source-line"
          style={
            {
              "--indent": Math.min(14, line.length - line.trimStart().length + 2) + "ch",
            } as React.CSSProperties
          }
          data-focus={match?.test(line)}
        >
          {highlight(line)}
        </span>
      ))}
    </pre>
  );
}
