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

export const result = ["ab", "sam", "samantha"].map((name) => ({
  name,
  client: validators.client.safeParse({ name }).success,
  checked: validators.clientChecked.safeParse({ name }).success,
  server: validators.server.safeParse({ name }).success,
}));
