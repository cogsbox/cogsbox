import { box } from "./tasks";

export function query() {
  const board = box.teams.createView({
    members: { tasks: true },
  });

  return board.defaults();
}
