import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED_INVENTORY, SEED_STARTER_INVENTORY } from "../daylight/food-seed";
import { FOOD_CATEGORIES, STORAGE_AREAS } from "../daylight/kitchen";
import { INSTACART, findStapleRow, STAPLE_SUGGESTIONS } from "../daylight/instacart-staples";

const suggestion = (name: string) => STAPLE_SUGGESTIONS.find((s) => s.name === name)!;

test("staple suggestions are unique and land in real storage areas and categories", () => {
  assert.equal(new Set(STAPLE_SUGGESTIONS.map((s) => s.name)).size, STAPLE_SUGGESTIONS.length);
  for (const s of STAPLE_SUGGESTIONS) {
    assert.ok((STORAGE_AREAS as readonly string[]).includes(s.area), `${s.name} area`);
    assert.ok(FOOD_CATEGORIES.includes(s.category), `${s.name} category`);
    assert.ok(!s.orders || s.orders <= INSTACART.total, `${s.name} orders`);
  }
});

test("each inventory row is claimed by at most one suggestion, under the names the starter items use", () => {
  const seed = [...SEED_INVENTORY, ...SEED_STARTER_INVENTORY];
  const claimed = new Map<string, string>();
  for (const s of STAPLE_SUGGESTIONS) {
    const row = findStapleRow(seed, s);
    if (!row) continue;
    assert.ok(!claimed.has(row.id), `${row.name} is claimed by both ${claimed.get(row.id)} and ${s.name}`);
    claimed.set(row.id, s.name);
  }
  assert.equal(findStapleRow(seed, suggestion("Colby Jack cheese"))?.name, "Block cheese");
  assert.equal(findStapleRow(seed, suggestion("Flour tortillas"))?.name, "Tortillas");
  assert.equal(findStapleRow(seed, suggestion("Sweet corn"))?.name, "Corn");
  assert.equal(findStapleRow(seed, suggestion("Greek yogurt 4-pack"))?.name, "Greek yogurt");
  assert.equal(findStapleRow([{ name: "Pepper" }], suggestion("Black pepper"))?.name, "Pepper");
  assert.equal(findStapleRow([{ name: "Rice" }], suggestion("Eggs")), undefined);
  assert.equal(findStapleRow([{ name: "Baby potatoes" }], suggestion("Little Yellows potatoes")), undefined);
});
