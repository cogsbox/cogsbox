import { box } from "./transforms";

const { toClient, toDb } = box.contact.transforms;

export const client = toClient({
  email: "sam@example.com",
  active: 1,
  channel: "email",
});

export const row = toDb({
  email: "sam@example.com",
  active: false,
  channel: "email",
});
