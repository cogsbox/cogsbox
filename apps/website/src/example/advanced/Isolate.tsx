import { useLayoutEffect, useRef } from "react";
import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  score: { home: 0, away: 0 },
});

export default function Isolate() {
  const score = useCogsState("score", { reactiveType: "none" });
  return (
    <>
      {score.$isolate((s) => (
        <Score team="Home" points={s.home.$get()} />
      ))}
      {score.$isolate((s) => (
        <Score team="Away" points={s.away.$get()} />
      ))}
      <div>
        <button onClick={() => score.home.$update((n) => n + 1)}>Home +1</button>
        <button onClick={() => score.away.$update((n) => n + 1)}>Away +1</button>
      </div>
      <button onClick={() => score.$update({ home: 0, away: 0 })}>Reset score</button>
    </>
  );
}

function Score({ team, points }: { team: string; points: number }) {
  const renders = useRef(0);
  const counter = useRef<HTMLOutputElement>(null);

  // Count committed renders without triggering another render.
  useLayoutEffect(() => {
    if (counter.current) counter.current.value = String(++renders.current);
  });

  return (
    <div className="cb-score">
      <strong>{team} · {points}</strong>
      <small>
        Renders · <output ref={counter} aria-label={`${team} renders`} />
      </small>
    </div>
  );
}
