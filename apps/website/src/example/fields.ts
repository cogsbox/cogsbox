import { createSchemaBox, s, schema } from "cogsbox-shape";
import { z } from "zod";

export const contact = schema({
  _tableName: "contacts",
  email: s.sqlite({ type: "text" }),
  active: s
    .sqlite({ type: "int" })
    .client(() => z.boolean())
    .transform({
      toClient: (n) => n === 1,
      toDb: (flag) => (flag ? 1 : 0),
    }),
  channel: s.sqlite({ type: "text" }).client({ value: "email" }),
  source: s.sqlite({ type: "text", sqlOnly: true }), // SQL only
  selected: s.client(false), // Client only
});

export const box = createSchemaBox({ contact }, {});
