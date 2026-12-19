import { createCogsState } from "cogsbox-state";

const { useCogsState } = createCogsState({
  ticketNumber: "101",
  tickets: [
    { id: 101, title: "Update docs", done: false },
    { id: 102, title: "Review PR", done: true },
  ],
});

export default function Lookup() {
  const tickets = useCogsState("tickets");
  const id = useCogsState("ticketNumber");
  const ticket = tickets.$findWith("id", Number(id.$get()));

  return (
    <>
      <label>
        Ticket number
        <input value={id.$get()} onChange={(e) => id.$update(e.target.value)} />
      </label>
      {ticket ? (
        <button aria-pressed={ticket.done.$get()} onClick={() => ticket.done.$toggle()}>
          {ticket.title.$get()}
        </button>
      ) : (
        <p>No matching ticket</p>
      )}
      <pre>{JSON.stringify(tickets.$get(), null, 2)}</pre>
    </>
  );
}
