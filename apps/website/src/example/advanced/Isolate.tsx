import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  score: { home: 0, away: 0 },
});

export default function Isolate() {
  const score = useCogsState("score", { reactiveType: "none" });
  return (
    <>
      {score.$isolate((s) => (
        <strong>Home · {s.home.$get()}</strong>
      ))}
      {score.$isolate((s) => (
        <strong>Away · {s.away.$get()}</strong>
      ))}
      <div>
        <button onClick={() => score.home.$update((n) => n + 1)}>Home +1</button>
        <button onClick={() => score.away.$update((n) => n + 1)}>Away +1</button>
      </div>
      <button onClick={() => score.$update({ home: 0, away: 0 })}>Reset score</button>
    </>
  );
}
