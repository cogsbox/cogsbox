import { it, expect } from "vitest";
import { createSqliteDb } from "cogsbox-shape/db/sqlite";
import { createPlaygroundApp } from "../src/server/app";

it("reconciles IDs, derives the name and persists edits through the API", async ({
  onTestFinished,
}) => {
  const db = await createSqliteDb(":memory:");
  onTestFinished(() => db.destroy());
  const app = await createPlaygroundApp(db);
  const defaults = await (await app.request("/api/defaults")).json();
  const post = (method: string, path: string, data: unknown) =>
    app.request(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  const response = await post("POST", "/api/users", {
    ...defaults,
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@example.org",
  });
  expect(response.status).toBe(201);
  const row = await response.json();
  expect(row).toMatchObject({ id: expect.any(Number), fullName: "Ada Lovelace", isActive: true });
  const url = "/api/users/" + row.id;
  const update = await post("PATCH", url, { lastName: "Byron", isActive: false });
  expect(update.status).toBe(200);
  const invalid = await post("PATCH", url, { email: "invalid" });
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toMatchObject({ issues: [{ path: ["email"] }] });
  const getUsers = async () => (await app.request("/api/users")).json();
  expect(await getUsers()).toMatchObject([
    { id: row.id, fullName: "Ada Byron", isActive: false, email: "ada@example.org" },
  ]);
  expect((await app.request(url, { method: "DELETE" })).ok).toBe(true);
  expect(await getUsers()).toEqual([]);
});
