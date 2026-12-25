/// <reference types="vite/client" />
import { PGlite } from "@electric-sql/pglite";
import shim from "./supabase-shim.sql?raw";

const migrations = import.meta.glob<string>("../../supabase/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

export async function freshDb(): Promise<PGlite> {
  const db = await PGlite.create();
  await db.exec(shim);
  for (const path of Object.keys(migrations).sort())
    await db.exec(migrations[path]);
  return db;
}

export async function as(
  db: PGlite,
  role: "anon" | "authenticated",
  userId?: string,
) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    userId ?? "",
  ]);
}
