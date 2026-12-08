import { ingredientKey } from "./kitchen";
import type { InventoryItem } from "./types";

/** Randy's Instacart receipts, read 2026-12-08: 44 orders, 28 of them placed in 2026. */
export const INSTACART = { year: 2026, total: 28 } as const;

export type StapleSuggestion = {
  name: string;
  area: string;
  category: string;
  /** Names this item may already go by in inventory. */
  also?: string[];
  /** 2026 orders that had it. Left off for things bought once every few months, like salt. */
  orders?: number;
};

/**
 * Repeat buys from those receipts. `orders` counts 2026 orders by exact product name, so an
 * item sold under several names is undercounted. "Add my staples" stars whatever is already in
 * inventory and adds the rest, stamping each with its Instacart count.
 */
export const STAPLE_SUGGESTIONS: StapleSuggestion[] = [
  { name: "Eggs", area: "Fridge", category: "Protein", also: ["Large eggs"], orders: 6 },
  { name: "Butter", area: "Fridge", category: "Dairy", also: ["Salted butter", "Sweet cream butter"], orders: 6 },
  {
    name: "Colby Jack cheese",
    area: "Fridge",
    category: "Dairy",
    also: ["Block cheese", "Colby Jack", "Colby jack cheese block"],
    orders: 13,
  },
  {
    name: "Sharp cheddar",
    area: "Fridge",
    category: "Dairy",
    also: ["Cheddar", "Cheddar cheese", "Sharp cheddar cheese block"],
    orders: 9,
  },
  { name: "Greek yogurt 4-pack", area: "Fridge", category: "Dairy", also: ["Greek yogurt"], orders: 7 },
  { name: "Almond milk", area: "Fridge", category: "Dairy", orders: 7 },
  { name: "Half & half", area: "Fridge", category: "Dairy", also: ["Half and half"], orders: 5 },
  {
    name: "Little Yellows potatoes",
    area: "Pantry",
    category: "Produce",
    also: ["Potatoes", "Golden potatoes", "Yellow potatoes"],
    orders: 10,
  },
  { name: "Caesar salad kit", area: "Fridge", category: "Produce", also: ["Caesar salad"], orders: 7 },
  { name: "Cucumbers", area: "Fridge", category: "Produce", also: ["Cucumber"], orders: 5 },
  {
    name: "Flour tortillas",
    area: "Pantry",
    category: "Grains & starches",
    also: ["Tortillas"],
    orders: 12,
  },
  {
    name: "Marinara sauce",
    area: "Pantry",
    category: "Sauces & condiments",
    also: ["Marinara", "Pasta sauce"],
    orders: 7,
  },
  {
    name: "Mac & cheese",
    area: "Pantry",
    category: "Grains & starches",
    also: ["Macaroni and cheese", "Mac and cheese", "Goodles"],
    orders: 7,
  },
  { name: "Applesauce cups", area: "Pantry", category: "Snacks & other", also: ["Applesauce"], orders: 8 },
  { name: "Sweet corn", area: "Freezer", category: "Produce", also: ["Corn", "Frozen corn"], orders: 6 },
  { name: "Gnocchi", area: "Pantry", category: "Grains & starches", orders: 5 },
  { name: "Salt", area: "Pantry", category: "Seasonings" },
  { name: "Black pepper", area: "Pantry", category: "Seasonings" },
];

const stapleKeys = (s: StapleSuggestion) => [s.name, ...(s.also ?? [])].map(ingredientKey);

/** The inventory row a suggestion refers to, if that food is already tracked. */
export function findStapleRow<T extends Pick<InventoryItem, "name">>(
  inventory: T[],
  s: StapleSuggestion,
): T | undefined {
  const keys = stapleKeys(s);
  return inventory.find((row) => keys.includes(ingredientKey(row.name)));
}
