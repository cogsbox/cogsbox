import { createSchemaBox, s, schema } from "cogsbox-shape";

export const contact = schema({
  _tableName: "contacts",
  email: s.sqlite({ type: "text" }),
  active: s.sqlite({ type: "int" }),
});

export const box = createSchemaBox({ contact }, {});
