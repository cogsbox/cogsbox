import { createSchemaBox, s, schema } from "cogsbox-shape";
import { contact } from "../transforms";

const teams = schema({
  _tableName: "teams",
  id: s.sqlite({ type: "int", pk: true }),
  name: s.sqlite({ type: "text" }),
  contacts: s.hasMany(),
});

const contacts = schema({
  _tableName: "contacts",
  teamId: s.reference(() => teams.id),
  name: s.sqlite({ type: "text" }),
  active: contact.active,
});

export const schemas = { teams, contacts };
export const box = createSchemaBox(schemas, {
  teams: {
    contacts: { fromKey: "id", toKey: contacts.teamId },
  },
});
