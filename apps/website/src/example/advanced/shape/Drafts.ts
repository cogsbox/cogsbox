import { createSchemaBox, s, schema } from "cogsbox-shape";
import { z } from "zod";

const notes = schema({
  _tableName: "notes",
  id: s.sqlite({ type: "int", pk: true }).client({
    value: () => "draft-" + crypto.randomUUID(),
    schema: z.string(),
    clientPk: true,
  }),
  title: s.sqlite({ type: "text" }).client({ value: "Untitled" }),
});

export const result = () => {
  const { generateDefaults, isClientRecord } = createSchemaBox({ notes }, {}).notes;
  return {
    draft: isClientRecord(generateDefaults()),
    saved: isClientRecord({ id: 42, title: "Minutes" }),
  };
};
