// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, test } from "vitest";
import { freshDb } from "./db";

let db: PGlite;

beforeAll(async () => {
  db = await freshDb();
});

function insertPlace(
  column: "food_score" | "value_score" | "name",
  value: number | null,
) {
  const name = column === "name" ? "" : "name, ";
  const nameValue = column === "name" ? "" : "'Sample Diner', ";
  return db.query(
    `insert into public.places (${name}${column}, source, place_type_id)
     values (${nameValue}$1, 'manual', (select id from public.place_types where slug = 'restaurant'))
     returning food_score::float8 as food_score`,
    [value],
  );
}

test("rejects a score that is not a half point", async () => {
  await expect(insertPlace("food_score", 4.3)).rejects.toThrow(
    /check constraint/,
  );
});

test("rejects a score above 5", async () => {
  await expect(insertPlace("value_score", 5.5)).rejects.toThrow(
    /check constraint/,
  );
});

test("accepts 0 and 5 and half points", async () => {
  for (const score of [0, 2.5, 5]) {
    const { rows } = await insertPlace("food_score", score);
    expect(rows).toEqual([{ food_score: score }]);
  }
});

test("requires a name", async () => {
  await expect(insertPlace("name", null)).rejects.toThrow(
    /null value in column "name"/,
  );
});

test("settings has one row with the v1 weights", async () => {
  const { rows } = await db.query(
    `select weight_food::float8, weight_service::float8, weight_value::float8,
       recommended_threshold::float8
     from public.settings`,
  );
  expect(rows).toEqual([
    {
      weight_food: 0.45,
      weight_service: 0.2,
      weight_value: 0.35,
      recommended_threshold: 4.5,
    },
  ]);
});

test("place types are seeded in order", async () => {
  const { rows } = await db.query<{ name: string }>(
    "select name from public.place_types order by sort_order",
  );
  expect(rows.map((row) => row.name)).toEqual([
    "Restaurant",
    "Cocktail bar",
    "Café / coffee shop",
    "Bubble tea / tea shop",
    "Bar",
    "Bakery",
    "Brewery / cidery / distillery",
    "Dessert / ice cream",
    "Food hall",
    "Food truck",
  ]);
});
