import { connect } from "cogsbox-shape/db";
import { box } from "./contacts";
import type { Database } from "./database";

export function query(db: Database, id: number) {
  const { teams } = connect(box, db);
  const roster = teams.createView({ contacts: true });
  return roster.findById(id);
}
