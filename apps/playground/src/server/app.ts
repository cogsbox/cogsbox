import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql, type Kysely } from "kysely";
import { connect } from "cogsbox-shape/db";
import { ZodError } from "zod";
import { box } from "../shared/schema.js";

export async function createPlaygroundApp(db: Kysely<unknown>) {
  await sql`
  CREATE TABLE IF NOT EXISTS playground_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstName VARCHAR(100) NOT NULL,
    lastName VARCHAR(100) NOT NULL,
    fullName VARCHAR(220) NOT NULL,
    email VARCHAR(255) NOT NULL,
    isActive INTEGER NOT NULL DEFAULT 1
  )
`.execute(db);

  const bx = connect(box, db);
  const app = new Hono();

  app.use("*", cors());
  app.onError((error, c) => {
    if (error instanceof ZodError) return c.json({ issues: error.issues }, 400);
    throw error;
  });

  app.get("/api/defaults", (c) => {
    return c.json(box.users.generateDefaults());
  });

  app.get("/api/users", async (c) => {
    const users = await bx.users.findMany({
      orderBy: { id: "desc" },
      limit: 50,
    });
    return c.json(users);
  });

  app.post("/api/users", async (c) => {
    const body = box.users.schemas.clientChecked.parse(await c.req.json());
    // Read back the stored row to include fields derived by forDb.
    const { id } = await bx.users.insert(body).ids();
    const user = await bx.users.findById(id);
    return c.json(user, 201);
  });

  app.patch("/api/users/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const body = box.users.schemas.clientChecked.partial().parse(await c.req.json());
    const user = await bx.users.update(id, body).full();
    return c.json(user);
  });

  app.delete("/api/users/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const result = await bx.users.delete(id);
    return c.json(result);
  });

  return app;
}
