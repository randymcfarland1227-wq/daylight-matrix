import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bookmarkletCode,
  cleanText,
  cleanUrl,
  findRecipeNodes,
  ingredientCore,
  instructionLines,
  inventoryMatch,
  isoMinutes,
  meatSwaps,
  parsePastedRecipes,
  parseRecipeHtml,
  recipeFromForm,
  recipeTags,
} from "../daylight/recipes";
import { allowedTarget } from "../../../recipe-reader/src/index";
import { useDaylight } from "../daylight/store";
import type { InventoryItem } from "../daylight/types";

// A page shaped like a WordPress + Yoast + WP Recipe Maker site: ads, story, and the recipe in an @graph.
const PAGE = `<!doctype html><html><head>
<script type="application/ld+json" class="yoast-schema-graph">{"@context":"https://schema.org","@graph":[
 {"@type":"WebPage","@id":"https://example.com/sweet-chili-chicken/#webpage","name":"Sweet Chili Chicken"},
 {"@type":["Recipe"],"name":"Sweet Chili Chicken &amp; Rice","description":"<p>Crispy chicken in a sticky sauce.</p>",
  "image":[{"@type":"ImageObject","url":"https://example.com/img/scc.jpg"}],
  "recipeYield":["4","4 servings"],"prepTime":"PT10M","cookTime":"PT20M","totalTime":"PT30M",
  "recipeIngredient":["1 1/2 lb boneless skinless chicken breasts, cubed","1 cup jasmine rice","1/2 cup sweet chili sauce","2 tbsp soy sauce","1 cup jasmine rice"],
  "recipeInstructions":[{"@type":"HowToSection","name":"Chicken","itemListElement":[{"@type":"HowToStep","text":"Toss the chicken in cornstarch."},{"@type":"HowToStep","text":"Fry until golden &#8211; about 6 minutes."}]},
   {"@type":"HowToSection","name":"Sauce","itemListElement":[{"@type":"HowToStep","text":"Simmer sweet chili sauce and soy sauce."}]}],
  "aggregateRating":{"ratingValue":"4.9"}}
]}</script>
<script type="application/ld+json">{ broken json </script>
</head><body><div class="ad">BUY NOW</div><p>My grandmother's story…</p></body></html>`;

const inv = (name: string, status: InventoryItem["status"] = "fine", cadence = "weekly"): InventoryItem => ({
  id: name,
  name,
  status,
  quantity: "1",
  category: "",
  storageLocation: "Fridge",
  cadence,
  notes: "",
});

test("reads the recipe out of a page's JSON-LD and ignores the rest", () => {
  const r = parseRecipeHtml(PAGE, "https://www.example.com/sweet-chili-chicken/?utm_source=pin&fbclid=x#comments");
  assert.ok(r);
  assert.equal(r.name, "Sweet Chili Chicken & Rice");
  assert.equal(r.minutes, 30);
  assert.equal(r.servings, "4 servings");
  assert.equal(r.image, "https://example.com/img/scc.jpg");
  assert.equal(r.note, "Crispy chicken in a sticky sauce.");
  assert.equal(r.sourceUrl, "https://www.example.com/sweet-chili-chicken/");
  assert.equal(r.site, "example.com");
  assert.equal(r.origin, "link");
  assert.deepEqual(r.ingredients, ["1 1/2 lb boneless skinless chicken breasts, cubed", "1 cup jasmine rice", "1/2 cup sweet chili sauce", "2 tbsp soy sauce"]);
  assert.deepEqual(r.steps, ["# Chicken", "Toss the chicken in cornstarch.", "Fry until golden – about 6 minutes.", "# Sauce", "Simmer sweet chili sauce and soy sauce."]);
  assert.deepEqual(r.uses, ["chicken breasts", "jasmine rice", "sweet chili sauce", "soy sauce"]);
});

test("pages without a recipe card give null", () => {
  assert.equal(parseRecipeHtml("<html><script type='application/ld+json'>{\"@type\":\"Article\",\"name\":\"x\"}</script></html>"), null);
  assert.equal(parseRecipeHtml("<html>no data</html>"), null);
});

test("finds Recipe nodes in arrays, mainEntity and full schema URLs", () => {
  assert.equal(findRecipeNodes([{ "@type": "Thing" }, { "@type": "http://schema.org/Recipe", name: "A" }]).length, 1);
  assert.equal(findRecipeNodes({ "@type": "WebPage", mainEntity: { "@type": "Recipe", name: "B" } }).length, 1);
});

test("small parsers", () => {
  assert.equal(isoMinutes("PT1H30M"), 90);
  assert.equal(isoMinutes("P0DT0H45M"), 45);
  assert.equal(isoMinutes("25"), 25);
  assert.equal(isoMinutes("soon"), null);
  assert.equal(cleanText("Mac &amp;amp; cheese &frac12; cup<br>now"), "Mac & cheese ½ cup now");
  assert.deepEqual(instructionLines("Boil water.\nAdd pasta."), ["Boil water.", "Add pasta."]);
  assert.deepEqual(instructionLines("<p>One.</p><p>Two.</p>"), ["One.", "Two."]);
  assert.equal(cleanUrl("javascript:alert(1)"), "");
  assert.equal(ingredientCore("2 cups shredded sharp cheddar cheese (8 oz)"), "sharp cheddar cheese");
  assert.equal(ingredientCore("3 cloves garlic, minced"), "garlic");
  assert.equal(ingredientCore("Salt and pepper, to taste"), "salt and pepper");
  assert.equal(ingredientCore("2 boneless, skinless chicken breasts (about 1.3 lbs. total) ($3.89)"), "chicken breasts");
  assert.equal(ingredientCore("1 cup sweet chili sauce* ($0.70)"), "sweet chili sauce");
  assert.equal(ingredientCore("1 lb. broccoli crown** (1.79)"), "broccoli crown");
});

test("matches recipe lines to inventory, skipping out and parked rows", () => {
  const rows = [inv("Chicken breast"), inv("Sharp cheddar cheese block"), inv("Butter", "out"), inv("Pierogies", "fine", "paused")];
  assert.equal(inventoryMatch("1 1/2 lb boneless chicken breasts, cubed", rows)?.name, "Chicken breast");
  assert.equal(inventoryMatch("1 cup shredded cheddar cheese", rows)?.name, "Sharp cheddar cheese block");
  assert.equal(inventoryMatch("2 tbsp butter", rows), null);
  assert.equal(inventoryMatch("6 pierogies", rows), null);
  assert.equal(inventoryMatch("1 cup rice", rows), null);
  const more = [...rows, inv("Rice"), inv("Milk")];
  assert.equal(inventoryMatch("1.5 cups jasmine rice ($0.99)", more)?.name, "Rice");
  assert.equal(inventoryMatch("1 13.5oz. can coconut milk ($1.79)", more), null, "coconut milk is not milk");
  assert.equal(inventoryMatch("2 boneless, skinless chicken breasts (about 1.3 lbs. total) ($3.89)", more)?.name, "Chicken breast");
});

test("tags and meat swaps follow the food profile", () => {
  assert.deepEqual(recipeTags({ name: "Chicken Alfredo", uses: ["fettuccine", "chicken"], minutes: 25, noCook: false }), ["Chicken", "Pasta", "Quick"]);
  assert.deepEqual(meatSwaps(["1 lb ground beef", "2 cups chicken broth", "4 slices bacon"]), ["ground beef"]);
});

test("pasted recipes: schema JSON from Claude, a list, or Body's own shape", () => {
  const many = parsePastedRecipes(JSON.stringify([
    { "@type": "Recipe", name: "One", recipeIngredient: ["1 egg"], recipeInstructions: ["Cook."], url: "https://a.com/one" },
    { "@type": "Recipe", name: "Two", recipeIngredient: ["2 eggs"], recipeInstructions: ["Cook."] },
  ]));
  assert.deepEqual(many.map((r) => r.name), ["One", "Two"]);
  assert.equal(many[0].sourceUrl, "https://a.com/one");
  const own = parsePastedRecipes(JSON.stringify({ name: "Mine", ingredients: ["1 tortilla"], steps: ["Fold."], minutes: 5 }));
  assert.equal(own[0].minutes, 5);
  assert.deepEqual(parsePastedRecipes("not a recipe"), []);
});

test("own recipe form: one per line, bullets stripped", () => {
  const r = recipeFromForm({ name: " Quesadilla ", minutes: "10", servings: "1", ingredients: "- 1 flour tortilla\n• 1 cup Colby Jack\n\n", steps: "1. Heat pan\n2) Fold", note: "", noCook: false });
  assert.ok(r);
  assert.equal(r.name, "Quesadilla");
  assert.deepEqual(r.ingredients, ["1 flour tortilla", "1 cup Colby Jack"]);
  assert.deepEqual(r.steps, ["Heat pan", "Fold"]);
  assert.equal(r.origin, "mine");
  assert.equal(recipeFromForm({ name: " ", minutes: "", servings: "", ingredients: "", steps: "", note: "", noCook: false }), null);
});

test("bookmarklet is a javascript: link that targets Body's Recipes tab", () => {
  const code = bookmarkletCode("https://randymcfarland1227-wq.github.io/");
  assert.ok(code.startsWith("javascript:(()=>{"));
  assert.ok(code.includes('"https://randymcfarland1227-wq.github.io/"'));
  assert.ok(code.includes("#/food/recipes"));
});

test("reader only fetches public web pages", () => {
  assert.ok(allowedTarget("https://www.budgetbytes.com/sweet-chili-chicken/"));
  for (const bad of ["http://localhost:8080/", "http://127.0.0.1/", "http://10.0.0.1/", "http://[::1]/", "https://intranet/", "https://a.com:8443/x", "https://user:pw@a.com/", "https://x.workers.dev/", "file:///etc/passwd", "ftp://a.com/"]) {
    assert.equal(allowedTarget(bad), null, bad);
  }
});

test("store: save, dedupe by link, add to Food options, queue, delete", () => {
  const s = () => useDaylight.getState();
  const r = parseRecipeHtml(PAGE, "https://example.com/sweet-chili-chicken/")!;
  assert.equal(s().queueRecipeLink("https://example.com/sweet-chili-chicken/?utm_medium=x"), true);
  assert.equal(s().queueRecipeLink("https://example.com/sweet-chili-chicken/"), false, "same link after cleaning");
  const before = s().recipes.length;
  const id = s().addRecipe(r);
  assert.equal(s().recipes.length, before + 1);
  assert.equal(s().recipeQueue.length, 0, "saving a queued link clears it from the queue");
  assert.equal(s().addRecipe({ ...r, name: "Renamed" }), id, "same link updates instead of duplicating");
  assert.equal(s().recipes.length, before + 1);
  s().recipeToMeal(id, ["Chicken breast", "jasmine rice"]);
  s().recipeToMeal(id, ["Chicken breast"]);
  assert.equal(s().savedMeals.filter((m) => m.recipeId === id).length, 1);
  s().updateRecipe(id, { name: "SCC" });
  assert.equal(s().savedMeals.find((m) => m.recipeId === id)?.name, "SCC");
  s().planMeal?.(1, `meal-${id}`);
  s().removeRecipe(id);
  assert.equal(s().recipes.some((x) => x.id === id), false);
  assert.equal(s().savedMeals.some((m) => m.recipeId === id), false);
  assert.equal(Object.values(s().mealPlan).flat().includes(`meal-${id}`), false);
});
