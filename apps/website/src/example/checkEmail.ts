import { box } from "./schema";

export const results = ["sam@example.com", "sam@"].map((email) => {
  const contact = { ...box.contact.generateDefaults(), email };
  const result = box.contact.validators.client.safeParse(contact);

  return result.success
    ? { email, valid: true }
    : { email, valid: false, message: result.error.issues[0]?.message };
});
