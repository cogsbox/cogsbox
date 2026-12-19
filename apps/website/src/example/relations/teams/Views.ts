import { addViews } from "cogsbox-shape";
import { connect } from "cogsbox-shape/db";
import { box } from "./tasks";
import type { Database } from "../database";

const views = addViews(box, {
  roster: box.teams.createView({ members: true }),
  board: box.teams.createView({
    members: { tasks: true },
  }),
});

export async function query(db: Database) {
  const tables = connect(views, db);
  return {
    roster: await tables.roster.findById(1),
    board: await tables.board.findById(1),
  };
}
