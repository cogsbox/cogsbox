import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  estimate: { hours: 4, rate: 60 },
});

export default function Total() {
  const estimate = useCogsState("estimate");
  const total = estimate.$derive((row) => row.hours.$get() * row.rate.$get());

  return (
    <>
      {(["hours", "rate"] as const).map((key) => (
        <label key={key}>
          {key} · {estimate[key].$get()}
          <input
            type="range"
            min={1}
            max={key === "hours" ? 12 : 120}
            value={estimate[key].$get()}
            onChange={(e) => estimate[key].$update(e.target.valueAsNumber)}
          />
        </label>
      ))}
      <strong>Total · ${total}</strong>
    </>
  );
}
