// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, test } from "vitest";
import { as, freshDb } from "./db";

let db: PGlite;

beforeAll(async () => {
  db = await freshDb();
});

test("switches role", async () => {
  await as(db, "anon");
  const { rows } = await db.query("select current_user");
  expect(rows).toEqual([{ current_user: "anon" }]);
});

test("sets the signed-in user", async () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  await as(db, "authenticated", userId);
  const { rows } = await db.query("select auth.uid()");
  expect(rows).toEqual([{ uid: userId }]);
});
