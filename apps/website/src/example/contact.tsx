import { useCogsState } from "./setup";
import { box } from "./schema";

export function Contact() {
  const { email, active } = useCogsState("contact");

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

export function ContactForm() {
  const { email, active } = useCogsState("contact");

  return (
    <>
      {email.$formElement(({ $inputProps }) => (
        <label>
          Email
          <input {...$inputProps} />
        </label>
      ))}
      <button role="switch" aria-checked={active.$get()} onClick={() => active.$toggle()}>
        Active
      </button>
    </>
  );
}

export type Row = ReturnType<typeof box.contact.transforms.parseForDb>;

export function ValidatedForm({ onSave }: { onSave: (row: Row) => void }) {
  const contact = useCogsState("contact");

  return (
    <>
      {contact.email.$formElement(({ $inputProps, message }) => (
        <label>
          Email
          <input {...$inputProps} aria-invalid={!!message} />
          {message && <span role="alert">{message}</span>}
        </label>
      ))}
      <button
        role="switch"
        aria-checked={contact.active.$get()}
        onClick={() => contact.active.$toggle()}
      >
        Active
      </button>
      <button
        onClick={() => {
          if (contact.$validateGroup(["email"]).success) {
            onSave(box.contact.transforms.parseForDb(contact.$get()));
          }
        }}
      >
        Save
      </button>
    </>
  );
}
