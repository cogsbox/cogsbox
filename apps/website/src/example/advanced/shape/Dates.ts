import { createSchemaBox, s, schema } from "cogsbox-shape";

const trips = schema({
  _tableName: "trips",
  start: s.sqlite({ type: "text" }),
  end: s.sqlite({ type: "text" }),
}).refine((rule) => [
  rule("server", ({ start, end }) => {
    if (!start || !end || start >= end) {
      return { path: ["end"], message: "Choose a return date after departure." };
    }
  }),
]);
const { validators } = createSchemaBox({ trips }, {}).trips;

const trip = validators.server.safeParse({
  start: "2027-04-12",
  end: "2027-04-10",
});

export const result = trip.success ? trip.data : trip.error.issues;
