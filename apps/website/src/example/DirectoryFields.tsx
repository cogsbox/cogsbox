import { useCogsState } from "./directory";

export function Contact() {
  const { email, active } = useCogsState("directory").contacts.$index(0);

  return (
    <>
      <label>
        Email
        <input value={email.$get()} onChange={(e) => email.$update(e.target.value)} />
      </label>
      <button role="switch" aria-checked={active.$get()} onClick={() => active.$toggle()}>
        Active
      </button>
    </>
  );
}

export function Collection({ email }: { email: string }) {
  const contacts = useCogsState("directory").contacts;

  return (
    <>
      {contacts.$list((person) => (
        <div className="cb-person">
          <span>{person.email.$get() || "No email"}</span>
          <button aria-pressed={person.active.$get()} onClick={() => person.active.$toggle()}>
            {person.active.$get() ? "Active" : "Inactive"}
          </button>
        </div>
      ))}
      <div className="cb-tools">
        <button onClick={() => contacts.$insert({ email, active: true })}>Add contact</button>
        <button disabled={contacts.$get().length === 1} onClick={() => contacts.$cut()}>
          Remove last
        </button>
      </div>
    </>
  );
}

type View = { onlyActive: boolean; ascending: boolean };

export function FilteredContacts({ onlyActive, ascending }: View) {
  const contacts = useCogsState("directory").contacts;

  return contacts
    .$filter((person) => !onlyActive || person.active)
    .$sort((a, b) => (ascending ? a.email.localeCompare(b.email) : b.email.localeCompare(a.email)))
    .$list((person) => (
      <div className="cb-person">
        <span>{person.email.$get() || "No email"}</span>
        <button aria-pressed={person.active.$get()} onClick={() => person.active.$toggle()}>
          {person.active.$get() ? "Active" : "Inactive"}
        </button>
      </div>
    ));
}

export function Selection() {
  const contacts = useCogsState("directory").contacts;
  const selected = contacts.$getSelected();

  return (
    <>
      {contacts.$list((person) => (
        <button
          type="button"
          className="cb-select-person"
          aria-pressed={person.$isSelected}
          onClick={() => person.$toggleSelected()}
        >
          {person.email.$get() || "No email"}
          <span>{person.active.$get() ? "Active" : "Inactive"}</span>
        </button>
      ))}
      {selected ? (
        <section className="cb-contact cb-selection-detail" aria-label="Selected contact">
          <h4>Edit contact</h4>
          {selected.email.$formElement(({ $inputProps }) => (
            <label>
              Email
              <input {...$inputProps} />
            </label>
          ))}
          <button
            type="button"
            role="switch"
            aria-checked={selected.active.$get()}
            onClick={() => selected.active.$toggle()}
          >
            Active
          </button>
        </section>
      ) : (
        <p>Select a contact to edit it.</p>
      )}
    </>
  );
}
