import { createCogsState } from "cogsbox-state";
import { views } from "./relations";

const roster = views.roster.defaults();
const { useCogsState } = createCogsState({
  roster: { ...roster, members: roster.members ?? [] },
});

export default function Roster() {
  const team = useCogsState("roster");
  return (
    <>
      <strong>{team.name.$get()}</strong>
      {team.members.$list((member, index) => (
        <label>
          Member {index + 1}
          <input value={member.name.$get()} onChange={(e) => member.name.$update(e.target.value)} />
        </label>
      ))}
      <strong>Roster data</strong>
      <pre>{JSON.stringify(team.$get(), null, 2)}</pre>
    </>
  );
}
