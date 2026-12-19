import { s, schema } from "cogsbox-shape";

const teams = schema({
  _tableName: "teams",
  id: s.sqlite({ type: "int", pk: true }),
  name: s.sqlite({ type: "text" }),
  members: s.hasMany({ count: 2 }),
});

export const memberFields = {
  _tableName: "members",
  id: s.sqlite({ type: "int", pk: true }),
  teamId: s.reference(() => teams.id),
  name: s.sqlite({ type: "text" }),
} as const;
const members = schema({ ...memberFields, team: s.hasOne() });

export const schemas = { teams, members };
