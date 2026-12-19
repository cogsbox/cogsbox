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
const { useCogsState } = createCogsState(
  { inviteErrors: { name: "", address: "" } },
  { plugins: [createShapePlugin(box)] },
);
const failure = z.object({ issues: z.array(z.object({ message: z.string() })) });

export default function Groups() {
  const form = useCogsState("invite");
  const errors = useCogsState("inviteErrors");
  function check(keys: string[]) {
    const { results } = form.$validateGroup(keys);
    for (const result of results) {
      if (result.key !== "name" && result.key !== "address") continue;
      errors[result.key].$update(
        "error" in result && result.error
          ? (failure.parse(result.error).issues[0]?.message ?? "")
          : "",
      );
    }
  }
  return (
    <>
      {(["name", "address"] as const).map((key) => (
        <div key={key}>
          <label>
            {key}
            <input
              value={form[key].$get()}
              onChange={(e) => {
                form[key].$update(e.target.value);
                if (errors[key].$get()) check([key]);
              }}
            />
            {errors[key].$get() && <span role="alert">{errors[key].$get()}</span>}
          </label>
          <button onClick={() => check([key])}>Check {key}</button>
        </div>
      ))}
      <button onClick={() => check(["name", "address"])}>Check both</button>
    </>
  );
}
