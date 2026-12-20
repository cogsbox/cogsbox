import { createShapePlugin } from "cogsbox-shape/state";
import { createCogsState } from "cogsbox-state";
import { box } from "./relations";

const plugin = createShapePlugin(box, {
  state: {
    roster: { from: "teams", with: { members: true } },
  },
});
const { useCogsState } = createCogsState({}, { plugins: [plugin] });

export default function Roster() {
  const team = useCogsState("roster");
  return (
    <>
      <strong>{team.name.$get()}</strong>
      {team.members?.$list((member, index) =>
        member.name.$formElement(({ $inputProps }) => (
          <label>
            Member {index + 1}
            <input {...$inputProps} />
          </label>
        )),
      )}
      <strong>Roster data</strong>
      <pre>{JSON.stringify(team.$get(), null, 2)}</pre>
    </>
  );
}
