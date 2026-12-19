import { createSchemaBox, s, schema } from "cogsbox-shape";

const people = schema({
  _tableName: "people",
  first: s.sqlite({ type: "text" }),
  last: s.sqlite({ type: "text" }),
  display: s.client(""),
  search: s.sqlite({ type: "text", sqlOnly: true }),
}).derive({
  forClient: { display: (p) => p.first + " " + p.last },
  forDb: { search: (p) => (p.last + ", " + p.first).toLowerCase() },
});

const { transforms } = createSchemaBox({ people }, {}).people;

const client = transforms.toClient({
  first: "Ava",
  last: "Chen",
  search: "",
});

export const result = { client, row: transforms.toDb(client) };
