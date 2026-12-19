import { serve } from "@hono/node-server";
import { createSqliteDb } from "cogsbox-shape/db/sqlite";
import { createPlaygroundApp } from "./app.js";
const app = await createPlaygroundApp(await createSqliteDb(":memory:"));
serve(
  {
    fetch: app.fetch,
    hostname: "127.0.0.1",
    port: 5174,
  },
  (info) => {
    console.log(`API listening on http://${info.address}:${info.port}`);
  },
);
