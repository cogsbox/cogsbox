import { connect } from "cogsbox-shape/db";
import { box } from "./relations";
import type { Database } from "../database";

export async function query(db: Database) {
  const { members } = connect(box, db);
  const added = await members
    .insert({ id: 5, teamId: 1, name: "Jo" })
    .full();

  await members.update(added.id, { teamId: 2 }).ids();
  const moved = await members.findById(added.id);

  await members.delete(added.id);
  const afterDelete = await members.findById(added.id);
  return { added, moved, afterDelete };
}
