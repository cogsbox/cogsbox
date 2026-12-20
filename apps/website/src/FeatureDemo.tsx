import { useState } from "react";
import type { FormStep } from "./catalog";
import { Contact, ContactForm, ValidatedForm, type Row } from "./example/contact";
import { useCogsState } from "./example/setup";
import { Readout } from "./Readout";

function FieldReadout({ field }: { field: "email" | "active" }) {
  const contact = useCogsState("contact");
  return <Readout field={field} value={contact[field].$get()} />;
}

export function FeatureDemo({ step }: { step: FormStep }) {
  const [payload, setPayload] = useState<Row>();
  return (
    <>
      <div
        className="cb-contact"
        onChangeCapture={() => setPayload(undefined)}
        onClickCapture={(event) => {
          if ((event.target as HTMLElement).closest('[role="switch"]')) setPayload(undefined);
        }}
      >
        {step === "integration" && <Contact />}
        {step === "forms" && <ContactForm />}
        {step === "validation" && <ValidatedForm onSave={setPayload} />}
      </div>
      <div className="cb-readouts">
        <h4>Contact card</h4>
        <FieldReadout field="email" />
        <FieldReadout field="active" />
      </div>
      <div role="status">
        {payload && (
          <div className="cb-values">
            <h4>Database payload</h4>
            <dl>
              <div>
                <dt>email</dt>
                <dd>{JSON.stringify(payload.email)}</dd>
              </div>
              <div>
                <dt>active</dt>
                <dd>{payload.active}</dd>
              </div>
              <div>
                <dt>channel</dt>
                <dd>{JSON.stringify(payload.channel)}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </>
  );
}
