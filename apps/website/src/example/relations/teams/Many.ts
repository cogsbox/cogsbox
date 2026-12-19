import { connect } from "cogsbox-shape/db";
import { box } from "./relations";
import type { Database } from "../database";

export async function query(db: Database) {
  const tables = connect(box, db);
  const roster = tables.teams.createView({
    members: true,
  });

  return roster.findById(1);
}
