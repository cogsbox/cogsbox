import { connect } from "cogsbox-shape/db";
import { box } from "./relations";
import type { Database } from "../database";

export async function query(db: Database) {
  const tables = connect(box, db);
  const profile = tables.members.createView({
    team: true,
  });

  return profile.findMany();
}
