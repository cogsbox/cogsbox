import { useState } from "react";
import { Collection, Contact, FilteredContacts, Selection } from "./example/DirectoryFields";
import { Readout } from "./Readout";
import { useCogsState } from "./example/directory";

function FieldReadout({ field }: { field: "email" | "active" }) {
  const person = useCogsState("directory").contacts.$index(0);
  return <Readout field={field} value={person[field].$get()} />;
}

function DirectoryView({ step }: { step: number }) {
  const contacts = useCogsState("directory").contacts;
  const [onlyActive, setOnlyActive] = useState(
    () => step === 5 && contacts.$get().some((person) => person.active),
  );
  const [ascending, setAscending] = useState(true);
  if (step === 4)
    return (
      <>
        <Collection email={`new${contacts.$get().length + 1}@example.com`} />
        <aside className="cb-compare">
          <h4>Toggle a row with useState</h4>
          <pre>{`setContacts(items => items.map(
  (item, i) => i === index
    ? { ...item, active: !item.active }
    : item
))`}</pre>
          <h4>Toggle a row with $list</h4>
          <pre>person.active.$toggle()</pre>
        </aside>
      </>
    );
  return (
    <>
      <div className="cb-tools">
        <button aria-pressed={onlyActive} onClick={() => setOnlyActive(!onlyActive)}>
          Active only
        </button>
        <button onClick={() => setAscending(!ascending)}>Email {ascending ? "A–Z" : "Z–A"}</button>
      </div>
      {onlyActive && !contacts.$get().some((person) => person.active) && (
        <p>No active contacts. Clear Active only to see everyone.</p>
      )}
      {step === 6 ? (
        <Selection onlyActive={onlyActive} ascending={ascending} />
      ) : (
        <>
          <FilteredContacts onlyActive={onlyActive} ascending={ascending} />

          <div className="cb-original">
            <h4>Original array</h4>
            {contacts.$get().map((person, i) => (
              <div key={i}>
                <small>[{i}]</small>
                <span>{person.email || "No email"}</span>
                <code key={String(person.active)} data-active={person.active}>
                  {String(person.active)}
                </code>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function DirectoryDemo({ step }: { step: number }) {
  if (step === 3)
    return (
      <>
        <div className="cb-contact">
          <h4>First contact</h4>
          <Contact />
        </div>
        <div className="cb-readouts">
          <h4>Components reading this contact</h4>
          <FieldReadout field="email" />
          <FieldReadout field="active" />
        </div>
      </>
    );
  return (
    <div className="cb-directory">
      <DirectoryView key={step === 4 ? "list" : "view"} step={step} />
    </div>
  );
}
