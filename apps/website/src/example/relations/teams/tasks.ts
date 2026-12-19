import { createSchemaBox, s, schema } from "cogsbox-shape";
import { memberFields, schemas as roster } from "./schema";

const members = schema({
  ...memberFields,
  tasks: s.hasMany({ count: 1 }),
});

export const taskFields = {
  _tableName: "tasks",
  id: s.sqlite({ type: "int", pk: true }),
  memberId: s.reference(() => members.id),
  title: s.sqlite({ type: "text" }),
} as const;
const tasks = schema(taskFields);

export const schemas = { tasks };
export const box = createSchemaBox(
  { teams: roster.teams, members, tasks },
  {
    teams: { members: { fromKey: "id", toKey: members.teamId } },
    members: { tasks: { fromKey: "id", toKey: tasks.memberId } },
  },
);
