import { connect } from "cogsbox-shape/db";
import { box } from "./tasks";
import type { Database } from "../database";

export async function query(db: Database) {
  const tables = connect(box, db);
  const board = tables.teams.createView({
    members: { tasks: true },
  });

  return board.findById(1);
}
