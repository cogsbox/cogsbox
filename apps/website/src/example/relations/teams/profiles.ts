import { createSchemaBox, s, schema } from "cogsbox-shape";
import { memberFields } from "./schema";

const members = schema({ ...memberFields, profile: s.hasOne() });
const profiles = schema({
  _tableName: "profiles",
  memberId: s.sqlite({ type: "int", pk: true }),
  role: s.sqlite({ type: "text" }),
});

export const schemas = { profiles };
export const box = createSchemaBox(
  { members, profiles },
  { members: { profile: { fromKey: "id", toKey: profiles.memberId } } },
);
