import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  guests: [{ name: "Sam" }],
  guestNames: "Ava, Kit, River",
});

export default function Batch() {
  const guests = useCogsState("guests");
  const names = useCogsState("guestNames");
  const rows = names
    .$get()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ name }));
  return (
    <>
      <label>
        Guest names
        <input value={names.$get()} onChange={(e) => names.$update(e.target.value)} />
      </label>
      <button
        disabled={!rows.length}
        onClick={() => {
          guests.$insertMany(rows);
          names.$update("");
        }}
      >
        Add {rows.length} guests
      </button>
      {guests.$list((guest) => (
        <div>
          {guest.name.$get()}
          <button onClick={() => guest.$cutThis()}>Remove</button>
        </div>
      ))}
    </>
  );
}
