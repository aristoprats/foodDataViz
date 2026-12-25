// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, test } from "vitest";
import { freshDb } from "./db";

let db: PGlite;

beforeAll(async () => {
  db = await freshDb();
});

async function insertPlace() {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.places (name, notes, source, place_type_id)
     values ('Sample Diner', 'a', 'manual', (select id from public.place_types where slug = 'restaurant'))
     returning id`,
  );
  return rows[0].id;
}

async function history(rowId: string) {
  const { rows } = await db.query<{
    table_name: string;
    row_id: string;
    action: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
  }>(
    `select table_name, row_id, action, before, after
     from public.change_log where row_id = $1 order by id`,
    [rowId],
  );
  return rows;
}

test("logs an insert", async () => {
  const rows = await history(await insertPlace());
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    action: "insert",
    before: null,
    after: { name: "Sample Diner" },
  });
});

test("logs an update with before and after", async () => {
  const id = await insertPlace();
  await db.query("update public.places set notes = 'b' where id = $1", [id]);
  expect((await history(id)).at(-1)).toMatchObject({
    before: { notes: "a" },
    after: { notes: "b" },
  });
});

test("logs trash and restore", async () => {
  const id = await insertPlace();
  await db.query("update public.places set deleted_at = now() where id = $1", [
    id,
  ]);
  expect((await history(id)).at(-1)?.action).toBe("trash");
  await db.query("update public.places set deleted_at = null where id = $1", [
    id,
  ]);
  expect((await history(id)).at(-1)?.action).toBe("restore");
});

test("skips updates that change nothing", async () => {
  const id = await insertPlace();
  await db.query("update public.places set notes = 'a' where id = $1", [id]);
  expect(await history(id)).toHaveLength(1);
});

test("logs settings changes", async () => {
  await db.query("update public.settings set recommended_threshold = 4");
  expect(await history("1")).toMatchObject([
    { table_name: "settings", row_id: "1" },
  ]);
  await db.query("update public.settings set recommended_threshold = 4.5");
});
