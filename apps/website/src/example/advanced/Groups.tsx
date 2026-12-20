import { createSchemaBox, s, schema } from "cogsbox-shape";
import { createShapePlugin } from "cogsbox-shape/state";
import { createCogsState } from "cogsbox-state";
import { z } from "zod";

const invite = schema({
  _tableName: "invites",
  name: s.sqlite({ type: "text" }).client(() => z.string().min(1, "Enter a name.")),
  address: s.sqlite({ type: "text" }).client(() => z.email("Enter a valid email.")),
});
const box = createSchemaBox({ invite }, {});
const { useCogsState } = createCogsState({}, { plugins: [createShapePlugin(box)] });

export default function Groups() {
  const form = useCogsState("invite");
  return (
    <>
      {(["name", "address"] as const).map((key) => (
        <div key={key}>
          {form[key].$formElement(({ $inputProps, message }) => (
            <label>
              {key}
              <input {...$inputProps} aria-invalid={!!message} />
              {message && <span role="alert">{message}</span>}
            </label>
          ))}
          <button onClick={() => form.$validateGroup([key])}>Check {key}</button>
        </div>
      ))}
      <button onClick={() => form.$validateGroup(["name", "address"])}>Check both</button>
    </>
  );
}
