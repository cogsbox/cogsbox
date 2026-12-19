import { addViews, createSchemaBox, s, schema } from "cogsbox-shape";
import { z } from "zod";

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
  team: s.hasOne(true),
  tasks: s.hasMany({ count: 1 }),
});

const tasks = schema({
  _tableName: "tasks",
  id: s.sqlite({ type: "int", pk: true }),
  memberId: s.reference(() => members.id),
  title: s.sqlite({ type: "text" }).client({ value: "First task" }),
  done: s
    .sqlite({ type: "int" })
    .client(() => z.boolean())
    .transform({
      toClient: (n) => n === 1,
      toDb: (done) => (done ? 1 : 0),
    }),
});

export const box = createSchemaBox(
  { teams, members, tasks },
  {
    teams: { members: { fromKey: "id", toKey: members.teamId } },
    members: {
      team: { fromKey: "teamId", toKey: teams.id },
      tasks: { fromKey: "id", toKey: tasks.memberId },
    },
  },
);

export const views = addViews(box, {
  roster: box.teams.createView({ members: true }),
  board: box.teams.createView({ members: { tasks: true } }),
});
