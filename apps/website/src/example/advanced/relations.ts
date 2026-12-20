import { createSchemaBox, s, schema } from "cogsbox-shape";

const teams = schema({
  _tableName: "teams",
  id: s.sqlite({ type: "int", pk: true }),
  name: s.sqlite({ type: "text" }).client({ value: "Studio" }),
  members: s.hasMany({ count: 2 }),
});

const members = schema({
  _tableName: "members",
  id: s.sqlite({ type: "int", pk: true }),
  teamId: s.reference(() => teams.id),
  name: s.sqlite({ type: "text" }).client({ value: "New member" }),
});

export const box = createSchemaBox(
  { teams, members },
  {
    teams: { members: { fromKey: "id", toKey: members.teamId } },
  },
);
