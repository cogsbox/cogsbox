import { createSchemaBox } from "cogsbox-shape";
import { schemas } from "./schema";

const { teams, members } = schemas;

export const box = createSchemaBox(schemas, {
  teams: {
    members: { fromKey: "id", toKey: members.teamId },
  },
  members: {
    team: { fromKey: "teamId", toKey: teams.id },
  },
});
