import { connect } from "cogsbox-shape/db";
import { box } from "./tags";
import type { Database } from "../database";

export async function query(db: Database) {
  const tables = connect(box, db);
  const tagged = tables.tasks.createView({
    links: { tag: true },
  });

  return tagged.findMany();
}
