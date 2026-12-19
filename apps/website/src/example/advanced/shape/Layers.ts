import { createSchemaBox, s, schema } from "cogsbox-shape";

const handles = schema({
  _tableName: "handles",
  name: s
    .sqlite({ type: "text" })
    .client({ value: "" })
    .clientCheck(({ client }) => client.min(3, "Use at least 3 characters"))
    .server(({ client }) => client.min(5, "Use at least 5 characters")),
});
const { validators } = createSchemaBox({ handles }, {}).handles;

const input = { name: "sam" };

export const result = {
  client: validators.client.safeParse(input).success,
  checked: validators.clientChecked.safeParse(input).success,
  server: validators.server.safeParse(input).success,
};
