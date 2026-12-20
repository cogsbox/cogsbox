import { createSchemaBox, s, schema } from "cogsbox-shape";

export const contact = schema({
  _tableName: "contacts",
  email: s.sqlite({ type: "text" }),
  active: s.sqlite({ type: "int" }),
  channel: s.sqlite({ type: "text" }).client({ value: "email" }),
});

export const box = createSchemaBox({ contact }, {});
