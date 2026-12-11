/**
 * Recipes without the ads.
 *
 * Almost every recipe site puts the recipe itself in the page as schema.org/Recipe
 * JSON-LD (it is what Google reads for recipe cards). Reading that block gives the
 * name, ingredients and steps with none of the page around it, so no AI is needed.
 *
 * This file is pure (no DOM, no fetch) so the app, the tests and the recipe-reader
 * Worker all share it.
 */
import type { InventoryItem, Recipe } from "./types";

/** The small Cloudflare Worker that fetches a page and returns only the parsed recipe. */
export const RECIPE_READER_URL = "https://recipe-reader.randymcfarland1227.workers.dev";

/** What a read gives back: a recipe without the app-side fields. */
export type ParsedRecipe = Omit<Recipe, "id" | "addedAt" | "favorite">;

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…",
  frac12: "½", frac14: "¼", frac34: "¾", frac13: "⅓", frac23: "⅔", frac18: "⅛", deg: "°", rsquo: "’", lsquo: "‘",
  rdquo: "”", ldquo: "“", eacute: "é", egrave: "è", times: "×", reg: "®", trade: "™", copy: "©",
};

/** Decode HTML entities, drop tags and squash whitespace. */
export function cleanText(input: unknown): string {
  if (input == null) return "";
  let s = String(input);
  for (let i = 0; i < 2; i += 1) {
    // Twice: some sites double-encode ("&amp;#39;").
    s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (whole, code: string) => {
      if (code[0] === "#") {
        const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
      }
      return ENTITIES[code.toLowerCase()] ?? whole;
    });
  }
  return s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every JSON-LD block in a page, parsed. Broken blocks are skipped. */
export function jsonLdBlocks(html: string): unknown[] {
  const out: unknown[] = [];
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    const raw = m[1]
      .replace(/^\s*<!--/, "")
      .replace(/-->\s*$/, "")
      .replace(/^\s*\/\/\s*<!\[CDATA\[/, "")
      .replace(/\/\/\s*\]\]>\s*$/, "")
      .trim();
    if (!raw) continue;
    try {
      out.push(JSON.parse(raw));
    } catch {
      // Some sites leave raw newlines inside strings; try once more without them.
      try {
        out.push(JSON.parse(raw.replace(/[\r\n\t]+/g, " ")));
      } catch {
        /* not readable */
      }
    }
  }
  return out;
}

const isRecipeType = (t: unknown): boolean =>
  (Array.isArray(t) ? t : [t]).some((x) => typeof x === "string" && /(^|[:/])recipe$/i.test(x.trim()));

/** All schema.org Recipe objects in parsed JSON-LD (handles @graph, arrays, mainEntity). */
export function findRecipeNodes(data: unknown, found: Record<string, unknown>[] = [], depth = 0): Record<string, unknown>[] {
  if (depth > 8 || data == null || typeof data !== "object") return found;
  if (Array.isArray(data)) {
    for (const item of data) findRecipeNodes(item, found, depth + 1);
    return found;
  }
  const node = data as Record<string, unknown>;
  if (isRecipeType(node["@type"])) {
    found.push(node);
    return found;
  }
  for (const key of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement", "item", "hasPart"]) {
    if (key in node) findRecipeNodes(node[key], found, depth + 1);
  }
  return found;
}

/** "PT1H30M" → 90. Plain numbers are minutes. */
export function isoMinutes(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (/^\d+$/.test(v)) return Number(v);
  const m = /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(v);
  if (!m) return null;
  const [, d, h, min, sec] = m.map((x) => (x ? Number(x) : 0));
  const total = Math.round(d * 1440 + h * 60 + min + sec / 60);
  return total > 0 ? total : null;
}

const asList = (v: unknown): unknown[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Steps from recipeInstructions: a string, HowToStep list, or HowToSections. Section names become "# Name" lines. */
export function instructionLines(value: unknown, depth = 0): string[] {
  if (depth > 5) return [];
  const out: string[] = [];
  for (const item of asList(value)) {
    if (typeof item === "string") {
      const parts = item.includes("\n") ? item.split(/\r?\n+/) : /<\/(p|li)>/i.test(item) ? item.split(/<\/(?:p|li)>/i) : [item];
      out.push(...parts.map(cleanText).filter(Boolean));
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const node = item as Record<string, unknown>;
    const type = asList(node["@type"]).join(" ");
    const children = node.itemListElement ?? node.steps;
    if (/HowToSection/i.test(type) || (children && !node.text)) {
      const name = cleanText(node.name);
      if (name) out.push(`# ${name}`);
      out.push(...instructionLines(children, depth + 1));
      continue;
    }
    const text = cleanText(node.text ?? node.name ?? node.description);
    if (text) out.push(text);
  }
  // Drop steps repeated word-for-word (some sites list them twice).
  return out.filter((line, i) => line.startsWith("# ") || out.indexOf(line) === i);
}

function firstText(value: unknown): string {
  for (const v of asList(value)) {
    const t = typeof v === "object" && v ? cleanText((v as Record<string, unknown>).name ?? "") : cleanText(v);
    if (t) return t;
  }
  return "";
}

function servingsText(value: unknown): string {
  const list = asList(value).map((v) => cleanText(v)).filter(Boolean);
  // Prefer "4 servings" over a bare "4" when both are given.
  return list.find((x) => /[a-z]/i.test(x)) ?? list[0] ?? "";
}

function imageUrl(value: unknown): string {
  for (const v of asList(value)) {
    const url = typeof v === "string" ? v : v && typeof v === "object" ? (v as Record<string, unknown>).url ?? (v as Record<string, unknown>)["@id"] : null;
    if (typeof url === "string" && /^https?:\/\//i.test(url)) return url;
  }
  return "";
}

/** Strip tracking bits (utm_*, fbclid…) and the #fragment. Returns "" for anything that is not a web link. */
export function cleanUrl(input: string): string {
  try {
    const u = new URL(input.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_|ref$|ref_|ck_subscriber_id|epik|_gl)/i.test(key)) u.searchParams.delete(key);
    }
    u.hash = "";
    return u.toString();
  } catch {
    return "";
  }
}

export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const UNITS =
  "cups?|c\\.|tablespoons?|tbsps?|tbs|tbsp\\.|teaspoons?|tsps?|tsp\\.|pounds?|lbs?|lb\\.|ounces?|oz\\.?|grams?|g|kg|kilograms?|ml|milliliters?|liters?|l|pinch(?:es)?|dash(?:es)?|cloves?|cans?|jars?|packages?|pkgs?|packets?|sticks?|slices?|pieces?|bunch(?:es)?|heads?|sprigs?|handfuls?|quarts?|qts?|pints?|pts?|fl\\.? oz|bags?|boxes|box|containers?|bottles?|large|medium|small|whole";
const PREP_WORDS =
  /\b(boneless|skinless|fresh(ly)?|frozen|chopped|minced|diced|sliced|shredded|grated|cubed|cooked|uncooked|raw|large|medium|small|extra|virgin|finely|roughly|thinly|divided|softened|melted|room temperature|packed|lightly|beaten|to taste|optional|plus more|about|approximately|halved|peeled|crushed|ground black|kosher|unsalted|salted|low[- ]sodium|reduced[- ]fat|full[- ]fat|organic|plain|block of|of)\b/gi;

/** The bare ingredient in a line: "2 boneless, skinless chicken breasts (1.3 lb) ($3.89)" → "chicken breasts". */
export function ingredientCore(line: string): string {
  const text = cleanText(line)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[*†‡]+/g, " ")
    .replace(/\$\s?\d+(\.\d+)?/g, " ");
  // The name is usually before the first comma, but "2 boneless, skinless chicken" puts it after.
  for (const part of text.split(/,|;| - | – | — |\bfor (?:serving|garnish|topping)\b|\bor more\b/)) {
    let s = part.replace(/^[\s\d¼½¾⅓⅔⅛.,/\-–x×]+/, "");
    s = s.replace(new RegExp(`^(?:(?:${UNITS})\\b\\.?\\s*)+`, "i"), "");
    s = s.replace(/^[\s\d¼½¾⅓⅔⅛.,/\-–]+/, "");
    s = s.replace(PREP_WORDS, " ").replace(/\s+/g, " ").trim().replace(/^(a|an|the)\s+/, "");
    if (/[a-z]{2}/.test(s)) return s;
  }
  return "";
}

const singular = (w: string) => (w.length > 3 && /ies$/.test(w) ? `${w.slice(0, -3)}y` : w.length > 3 && /(oes|ches|shes|sses)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w);
const WEAK = new Set(["block", "bag", "pack", "bottle", "jar", "can", "box", "store", "brand", "aldi", "kit", "cup", "cups", "and", "with", "of"]);
const words = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !WEAK.has(w))
      .map(singular),
  );

/** Extra words that don't change what the food is ("jasmine rice" is still rice; "coconut milk" is not milk). */
const SOFT = new Set(["jasmine", "basmati", "white", "brown", "long", "grain", "whole", "sharp", "mild", "shredded", "sea", "kosher", "yellow", "russet", "baby", "gold", "red", "dried", "large", "small", "medium", "fresh", "frozen", "boneless", "skinless", "unsalted", "salted", "extra", "virgin", "all", "purpose", "plain", "granulated", "fine", "coarse", "freshly", "cracked", "black", "breast", "tender", "thigh"]);

/** The inventory row a recipe line uses, if Body has one. Out and parked rows don't count. */
export function inventoryMatch(line: string, inventory: InventoryItem[]): InventoryItem | null {
  const core = words(ingredientCore(line));
  if (!core.size) return null;
  let best: { item: InventoryItem; score: number } | null = null;
  for (const item of inventory) {
    if (item.status === "out" || item.cadence === "paused") continue;
    const inv = words(item.name);
    if (!inv.size) continue;
    // "cheddar cheese" fits "Sharp cheddar cheese block"; "jasmine rice" fits "Rice".
    const coreInInv = [...core].every((w) => inv.has(w));
    const invInCore = [...inv].every((w) => core.has(w)) && [...core].every((w) => inv.has(w) || SOFT.has(w));
    if (!coreInInv && !invInCore) continue;
    const score = inv.size * 2 + (coreInInv ? 1 : 0);
    if (!best || score > best.score) best = { item, score };
  }
  return best?.item ?? null;
}

const TAGS: [string, RegExp][] = [
  ["Chicken", /\bchicken\b/i],
  ["Pasta", /\b(pasta|spaghetti|penne|fettuccine|linguine|noodles?|macaroni|rigatoni|gnocchi|tortellini|ravioli|orzo|ziti)\b/i],
  ["Rice", /\brice\b/i],
  ["Potatoes", /\bpotato(es)?\b/i],
  ["Breakfast", /\b(pancakes?|waffles?|french toast|omelet+e?|scrambled|breakfast|bagel|muffins?|oats|oatmeal)\b/i],
  ["Sweet", /\b(cookies?|brownies?|cake|chocolate chip|dessert|frosting|cinnamon rolls?|muffins?|banana bread|pie)\b/i],
];

/** Quick filter tags from the name and ingredients. */
export function recipeTags(r: Pick<Recipe, "name" | "uses" | "minutes" | "noCook"> & { ingredients?: string[] }): string[] {
  const hay = [r.name, ...(r.ingredients ?? r.uses)].join(" \n ");
  const tags = TAGS.filter(([, re]) => re.test(hay)).map(([t]) => t);
  if (r.noCook || (r.minutes != null && r.minutes <= 30)) tags.push("Quick");
  return tags;
}

/** Meats Randy doesn't eat (food profile: chicken only, bacon OK, sausage only in gravy). Swap note per line. */
export function meatSwaps(lines: string[]): string[] {
  const out = new Set<string>();
  for (const line of lines) {
    const l = line.toLowerCase();
    if (/\bchicken\b|\bbacon\b|\bbroth\b|\bstock\b|\bbouillon\b/.test(l)) continue;
    const hit = /\b(ground beef|beef|steak|pork|ham|lamb|veal|turkey|shrimp|salmon|tuna|fish|sausage|chorizo|prosciutto|pancetta|meatballs?)\b/.exec(l);
    if (hit) out.add(hit[1]);
  }
  return [...out];
}

/** schema.org Recipe object → Body recipe. Returns null when there is nothing usable. */
export function normalizeRecipe(node: Record<string, unknown>, url = ""): ParsedRecipe | null {
  const name = cleanText(node.name ?? node.headline);
  const ingredients = asList(node.recipeIngredient ?? node.ingredients)
    .map(cleanText)
    .filter(Boolean)
    .filter((line, i, all) => all.indexOf(line) === i);
  const steps = instructionLines(node.recipeInstructions);
  if (!name || (!ingredients.length && !steps.length)) return null;
  const total = isoMinutes(node.totalTime);
  const parts = (isoMinutes(node.prepTime) ?? 0) + (isoMinutes(node.cookTime) ?? 0);
  const minutes = total ?? (parts > 0 ? parts : null);
  const source = cleanUrl(url || (typeof node.url === "string" ? node.url : ""));
  const uses = ingredients.map(ingredientCore).filter((x, i, all) => x && all.indexOf(x) === i);
  const description = cleanText(node.description);
  return {
    name,
    minutes,
    noCook: false,
    uses,
    ingredients,
    steps,
    note: description.length > 280 ? `${description.slice(0, 277).trimEnd()}…` : description,
    servings: servingsText(node.recipeYield),
    image: imageUrl(node.image),
    origin: "link",
    sourceUrl: source || undefined,
    site: siteName(source) || firstText(node.publisher) || undefined,
  };
}

/** A whole HTML page → its recipe (the first one with ingredients or steps). */
export function parseRecipeHtml(html: string, url = ""): ParsedRecipe | null {
  for (const block of jsonLdBlocks(html)) {
    for (const node of findRecipeNodes(block)) {
      const recipe = normalizeRecipe(node, url);
      if (recipe) return recipe;
    }
  }
  return null;
}

/**
 * Pasted text → recipes. Accepts schema.org Recipe JSON (one, a list, or a page's JSON-LD)
 * — what Claude hands back after reading queued links — or Body's own recipe shape.
 */
export function parsePastedRecipes(text: string): ParsedRecipe[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch {
    // Maybe it is page HTML.
    const one = parseRecipeHtml(trimmed);
    return one ? [one] : [];
  }
  const nodes = findRecipeNodes(data);
  const fromSchema = nodes.map((n) => normalizeRecipe(n, typeof n.url === "string" ? n.url : "")).filter((r): r is ParsedRecipe => !!r);
  if (fromSchema.length) return fromSchema;
  // Body's own shape: { name, ingredients[], steps[] }.
  return asList(data)
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) =>
      normalizeRecipe(
        { ...x, recipeIngredient: x.ingredients ?? x.recipeIngredient, recipeInstructions: x.steps ?? x.recipeInstructions, totalTime: x.minutes ?? x.totalTime, recipeYield: x.servings ?? x.recipeYield },
        typeof x.sourceUrl === "string" ? x.sourceUrl : typeof x.url === "string" ? x.url : "",
      ),
    )
    .filter((r): r is ParsedRecipe => !!r);
}

/** Your own recipe from the form: one ingredient per line, one step per line ("# Sauce" starts a section). */
export function recipeFromForm(input: { name: string; minutes: string; servings: string; ingredients: string; steps: string; note: string; noCook: boolean }): ParsedRecipe | null {
  const name = input.name.trim();
  if (!name) return null;
  const lines = (s: string) =>
    s
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
      .filter(Boolean);
  const ingredients = lines(input.ingredients);
  const minutes = Number.parseInt(input.minutes, 10);
  return {
    name,
    minutes: Number.isFinite(minutes) && minutes > 0 ? minutes : null,
    noCook: input.noCook,
    servings: input.servings.trim(),
    ingredients,
    uses: ingredients.map(ingredientCore).filter((x, i, all) => x && all.indexOf(x) === i),
    steps: lines(input.steps),
    note: input.note.trim(),
    origin: "mine",
  };
}

/** Ingredient lines to show: full lines when we have them, else the bare names (starter recipes). */
export const ingredientLines = (r: Recipe): string[] => (r.ingredients?.length ? r.ingredients : r.uses);

export const recipeOrigin = (r: Recipe): "starter" | "mine" | "link" => r.origin ?? "starter";

/** Same page already saved? Compares cleaned links. */
export const sameLink = (a?: string, b?: string) => !!a && !!b && cleanUrl(a) === cleanUrl(b);

/**
 * Bookmarklet: run on a recipe page, it lifts the page's Recipe JSON-LD and opens Body's
 * Recipes tab with it (?recipe=…). Works where the reader can't (sites that block servers).
 */
export function bookmarkletCode(bodyUrl: string): string {
  const fn = `(()=>{const f=[],w=(d,n)=>{if(!d||typeof d!='object'||n>8)return;if(Array.isArray(d))return d.forEach(x=>w(x,n+1));const t=[].concat(d['@type']||[]).join(' ');if(/recipe/i.test(t)){f.push(d);return}['@graph','mainEntity','itemListElement','hasPart'].forEach(k=>w(d[k],n+1))};document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{w(JSON.parse(s.textContent),0)}catch(e){}});if(!f.length){alert('No recipe found on this page. Add the link to the Body queue instead.');return}const r=f[0];['review','reviews','aggregateRating','video','comment','interactionStatistic','author','publisher','isPartOf','mainEntityOfPage'].forEach(k=>delete r[k]);r.url=location.href.split('#')[0];location.href=${JSON.stringify(bodyUrl)}+'?recipe='+encodeURIComponent(JSON.stringify(r))+'#/food/recipes'})()`;
  return `javascript:${fn}`;
}

/** The note Claude gets with the queue: what to read and what shape to hand back. */
export function queuePrompt(urls: string[]): string {
  return [
    "Read these recipe links for my Body Recipes tab. For each one, open the page and give me the recipe as schema.org Recipe JSON (name, recipeYield, totalTime, recipeIngredient[], recipeInstructions[], url).",
    "Copy the recipe exactly as written (no ads, no story). Put them all in one JSON array I can paste into Body → Food → Recipes → Paste recipes.",
    "",
    ...urls,
  ].join("\n");
}
