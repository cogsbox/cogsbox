import { createSqliteDb } from "cogsbox-shape/db/sqlite";

export type Database = Awaited<ReturnType<typeof createSqliteDb>>;

export function openDatabase(path = "board.sqlite") {
  return createSqliteDb(path);
}
