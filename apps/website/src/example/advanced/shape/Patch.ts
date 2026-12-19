import { box } from "../../schema";

const { parsePatchForDb } = box.contact.transforms;

export const result = {
  changeStatus: parsePatchForDb({ active: true }),
  changeEmail: parsePatchForDb({ email: "ava@example.com" }),
};
