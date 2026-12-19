import { connect } from "cogsbox-shape/db";
import { box } from "./profiles";
import type { Database } from "../database";

export async function query(db: Database) {
  const tables = connect(box, db);
  const member = tables.members.createView({
    profile: true,
  });

  return member.findById(2);
}
