import { box } from "../../schema";

const emailOnly = box.contact.schemas.client.pick({ email: true });

export const result = emailOnly.parse({
  email: "ava@example.com",
  active: true,
});
