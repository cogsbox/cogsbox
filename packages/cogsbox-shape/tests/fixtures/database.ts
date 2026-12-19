import { it as base } from 'vitest';
import { createSqliteDb } from 'cogsbox-shape/db/sqlite';
import { Kysely, sql } from 'kysely';
export type TestDb = {
  users: {
    id: number;
    name: string;
    email: string;
    tenant_id: string | null;
    isActive: number;
  };
  aliased_users: {
    user_id: number;
    name: string;
  };
  derived_users: {
    id: number;
    firstName: string;
    lastName: string;
    fullName: string;
  };
  sql_only_required_users: {
    id: number;
    name: string;
    tenant_id: string;
  };
  refined_events: {
    id: number;
    startDate: string;
    endDate: string;
    isPublished: number;
    content: string | null;
  };
  view_factories: {
    id: number;
    name: string;
    isActive: number;
  };
  view_boxes: {
    id: number;
    factoryId: number;
    label: string;
  };
  view_box_variants: {
    id: number;
    boxId: number;
    color: string;
  };
};
export async function seedUsers(db: Kysely<TestDb>) {
  await sql`INSERT INTO users (name, email, isActive) VALUES
    ('Alice', 'alice@example.org', 1), ('Bob', 'bob@example.org', 0), ('Cara', 'cara@example.org', 0)`.execute(
    db,
  );
}
export const it = base.extend<{ db: Kysely<TestDb> }>({
  db: async ({ task: _task }, use) => {
    const db = await createSqliteDb<TestDb>(':memory:');
    try {
      await sql`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        tenant_id VARCHAR(100),
        isActive INTEGER NOT NULL DEFAULT 0
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS aliased_users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS derived_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firstName VARCHAR(100) NOT NULL,
        lastName VARCHAR(100) NOT NULL,
        fullName VARCHAR(220) NOT NULL
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS sql_only_required_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        tenant_id VARCHAR(100) NOT NULL
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS refined_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        startDate VARCHAR(20) NOT NULL,
        endDate VARCHAR(20) NOT NULL,
        isPublished INTEGER NOT NULL DEFAULT 0,
        content VARCHAR(500)
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS view_factories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        isActive INTEGER NOT NULL DEFAULT 0
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS view_boxes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        factoryId INTEGER NOT NULL,
        label VARCHAR(100) NOT NULL
      )
    `.execute(db);

      await sql`
      CREATE TABLE IF NOT EXISTS view_box_variants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        boxId INTEGER NOT NULL,
        color VARCHAR(40) NOT NULL
      )
    `.execute(db);
      await use(db);
    } finally {
      await db.destroy();
    }
  },
});
