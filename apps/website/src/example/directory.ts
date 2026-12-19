import { createCogsState } from "cogsbox-state";

export const { useCogsState } = createCogsState({
  directory: {
    contacts: [
      { email: "sam@example.com", active: true },
      { email: "ava@example.com", active: false },
      { email: "lee@example.com", active: true },
    ],
  },
});
