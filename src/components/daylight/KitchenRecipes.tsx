import { BookOpen, ChefHat, Clipboard, ExternalLink, Link2, Loader2, PenLine, Plus, RotateCw, Search, ShoppingCart, Star, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  RECIPE_READER_URL,
  bookmarkletCode,
  cleanUrl,
  ingredientCore,
  ingredientLines,
  inventoryMatch,
  meatSwaps,
  parsePastedRecipes,
  queuePrompt,
  recipeFromForm,
  recipeOrigin,
  recipeTags,
  siteName,
  type ParsedRecipe,
} from "@/lib/daylight/recipes";
import { useDaylight } from "@/lib/daylight/store";
import type { InventoryItem, Recipe, RecipeLink } from "@/lib/daylight/types";

type Show = "all" | "mine" | "link" | "starter" | "queue";
type Mode = "link" | "write" | "paste";
type Draft = { name: string; minutes: string; servings: string; ingredients: string; steps: string; note: string; noCook: boolean };
const EMPTY: Draft = { name: "", minutes: "", servings: "", ingredients: "", steps: "", note: "", noCook: false };
const TAG_ORDER = ["Chicken", "Pasta", "Rice", "Potatoes", "Breakfast", "Sweet", "Quick"];
const ORIGIN_LABEL = { starter: "Starter", mine: "Mine", link: "Link" } as const;

/** Reader override for testing (localStorage "daylight.recipeReader" = http://localhost:8787). */
const readerBase = () => (typeof localStorage !== "undefined" && localStorage.getItem("daylight.recipeReader")) || RECIPE_READER_URL;

async function readLink(url: string): Promise<{ recipe?: ParsedRecipe; error?: string }> {
  try {
    const res = await fetch(`${readerBase()}/read?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(25000) });
    const data = (await res.json()) as { ok: boolean; recipe?: ParsedRecipe; error?: string };
    return data.ok && data.recipe ? { recipe: data.recipe } : { error: data.error ?? "Couldn't read that page." };
  } catch {
    return { error: "The recipe reader isn't reachable." };
  }
}

const draftOf = (r: Recipe): Draft => ({
  name: r.name,
  minutes: r.minutes ? String(r.minutes) : "",
  servings: r.servings ?? "",
  ingredients: ingredientLines(r).join("\n"),
  steps: r.steps.join("\n"),
  note: r.note,
  noCook: r.noCook,
});

export function KitchenRecipes() {
  const s = useDaylight();
  const [show, setShow] = useState<Show>("all");
  const [mode, setMode] = useState<Mode>("link");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const [previews, setPreviews] = useState<ParsedRecipe[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [paste, setPaste] = useState("");
  const [retrying, setRetrying] = useState<string | null>(null);

  // Arrivals from the bookmarklet: ?recipe=<schema.org JSON>#/food/recipes
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get("recipe");
    if (!raw) return;
    const found = parsePastedRecipes(raw);
    if (found.length) setPreviews(found);
    else setNote({ tone: "warn", text: "The bookmark sent a page Body couldn't read." });
    params.delete("recipe");
    const search = params.toString();
    history.replaceState(history.state, "", `${location.pathname}${search ? `?${search}` : ""}${location.hash}`);
  }, []);

  const counts = useMemo(() => {
    const c = { all: s.recipes.length, mine: 0, link: 0, starter: 0, queue: s.recipeQueue.length };
    for (const r of s.recipes) c[recipeOrigin(r)] += 1;
    return c;
  }, [s.recipes, s.recipeQueue]);

  const tagged = useMemo(() => new Map(s.recipes.map((r) => [r.id, recipeTags(r)])), [s.recipes]);
  const tagCounts = useMemo(() => {
    const out = new Map<string, number>();
    for (const tags of tagged.values()) for (const t of tags) out.set(t, (out.get(t) ?? 0) + 1);
    return TAG_ORDER.filter((t) => out.get(t)).map((t) => [t, out.get(t)!] as const);
  }, [tagged]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return s.recipes
      .filter((r) => show === "all" || show === "queue" || recipeOrigin(r) === show)
      .filter((r) => !tag || tagged.get(r.id)?.includes(tag))
      .filter((r) => !needle || [r.name, r.site ?? "", ...ingredientLines(r)].join(" ").toLowerCase().includes(needle))
      .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || a.name.localeCompare(b.name));
  }, [s.recipes, show, tag, q, tagged]);

  const getLink = async () => {
    const url = cleanUrl(link);
    if (!url) return setNote({ tone: "warn", text: "That doesn't look like a web link." });
    const saved = s.recipes.find((r) => r.sourceUrl === url);
    if (saved) {
      setOpen(saved.id);
      setLink("");
      return setNote({ tone: "ok", text: `Already saved: ${saved.name}.` });
    }
    setBusy(true);
    setNote(null);
    const res = await readLink(url);
    setBusy(false);
    if (res.recipe) {
      setPreviews([res.recipe]);
      setLink("");
      return;
    }
    s.queueRecipeLink(url, res.error);
    setLink("");
    setNote({ tone: "warn", text: `${res.error} Added it to the queue.` });
  };

  const queueOnly = () => {
    const url = cleanUrl(link);
    if (!url) return setNote({ tone: "warn", text: "That doesn't look like a web link." });
    const added = s.queueRecipeLink(url);
    setLink("");
    setNote({ tone: "ok", text: added ? `Queued ${siteName(url)}.` : "That link is already in the queue." });
  };

  const savePreview = (p: ParsedRecipe) => {
    const id = s.addRecipe(p);
    setPreviews((all) => all.filter((x) => x !== p));
    setOpen(id);
    setShow("all");
    s.showToast(`Saved ${p.name}`);
  };

  const saveDraft = () => {
    const r = recipeFromForm(draft);
    if (!r) return;
    if (editing) {
      const old = s.recipes.find((x) => x.id === editing);
      // Edited link recipes stay links (keep source, image, site).
      s.updateRecipe(editing, { ...r, origin: old?.origin ?? r.origin });
      setOpen(editing);
      setEditing(null);
    } else {
      setOpen(s.addRecipe(r));
    }
    setDraft(EMPTY);
    s.showToast(`Saved ${r.name}`);
  };

  const startEdit = (r: Recipe) => {
    setEditing(r.id);
    setDraft(draftOf(r));
    setMode("write");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const retry = async (row: RecipeLink) => {
    setRetrying(row.id);
    const res = await readLink(row.url);
    setRetrying(null);
    if (res.recipe) {
      s.addRecipe(res.recipe); // also clears it from the queue
      return true;
    }
    s.updateRecipeLink(row.id, { tries: row.tries + 1, error: res.error });
    return false;
  };

  const retryAll = async () => {
    let got = 0;
    for (const row of [...s.recipeQueue]) if (await retry(row)) got += 1;
    s.showToast(got ? `Read ${got} recipe${got === 1 ? "" : "s"} from the queue` : "Nothing new could be read. Copy them for Claude.");
  };

  const copyForClaude = async () => {
    await navigator.clipboard.writeText(queuePrompt(s.recipeQueue.map((r) => r.url)));
    s.showToast("Copied. Paste it to your Body chat.");
  };

  const readPaste = () => {
    const found = parsePastedRecipes(paste);
    if (!found.length) return setNote({ tone: "warn", text: "No recipe found in what you pasted." });
    setPreviews(found);
    setPaste("");
    setNote(null);
  };

  return (
    <div className="inv rcp" data-testid="recipes">
      <div className="inv-tiles rcp-tiles">
        {(
          [
            ["all", "All recipes", "tone-plain"],
            ["mine", "Mine", "tone-produce"],
            ["link", "From links", "tone-dairy"],
            ["starter", "Starters", "tone-pantry"],
            ["queue", "In the queue", counts.queue ? "tone-soon" : "tone-check"],
          ] as const
        ).map(([id, label, tone]) => (
          <button key={id} type="button" className={`inv-tile ${tone}`} aria-pressed={show === id} onClick={() => setShow(show === id && id !== "all" ? "all" : id)}>
            <b>{counts[id]}</b>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <section className="rcp-add">
        <div className="rcp-modes" role="tablist" aria-label="Add a recipe">
          {(
            [
              ["link", "Add a link", Link2],
              ["write", editing ? "Edit recipe" : "Write my own", PenLine],
              ["paste", "Paste recipes", Clipboard],
            ] as const
          ).map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        {mode === "link" ? (
          <div className="rcp-pane">
            <form
              className="inv-add rcp-link"
              onSubmit={(e) => {
                e.preventDefault();
                void getLink();
              }}
            >
              <Link2 className="size-4 shrink-0" />
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a recipe link" inputMode="url" aria-label="Recipe link" />
              <button type="submit" disabled={!link.trim() || busy}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : "Get recipe"}
              </button>
              <button type="button" className="rcp-quiet" disabled={!link.trim() || busy} onClick={queueOnly}>
                Queue it
              </button>
            </form>
            <p className="rcp-hint">Body reads the recipe card built into the page: ingredients and steps only, no ads or life story. If a site won't share it, the link waits in the queue.</p>
          </div>
        ) : mode === "write" ? (
          <form
            className="rcp-pane rcp-form"
            onSubmit={(e) => {
              e.preventDefault();
              saveDraft();
            }}
          >
            <input className="rcp-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Recipe name" aria-label="Recipe name" />
            <div className="rcp-form-row">
              <label>
                Minutes <input inputMode="numeric" value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: e.target.value })} />
              </label>
              <label>
                Makes <input value={draft.servings} onChange={(e) => setDraft({ ...draft, servings: e.target.value })} placeholder="2 servings" />
              </label>
              <label className="rcp-check">
                <input type="checkbox" checked={draft.noCook} onChange={(e) => setDraft({ ...draft, noCook: e.target.checked })} /> No cook
              </label>
            </div>
            <div className="rcp-form-cols">
              <label>
                Ingredients <small>one per line</small>
                <textarea rows={7} value={draft.ingredients} onChange={(e) => setDraft({ ...draft, ingredients: e.target.value })} placeholder={"2 chicken breasts\n1 cup rice\n2 tbsp sweet chili sauce"} />
              </label>
              <label>
                Steps <small>one per line · "# Sauce" starts a section</small>
                <textarea rows={7} value={draft.steps} onChange={(e) => setDraft({ ...draft, steps: e.target.value })} placeholder={"Cube the chicken.\nCook the rice.\nToss with sauce."} />
              </label>
            </div>
            <input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Notes (optional)" aria-label="Notes" />
            <div className="rcp-actions">
              <button type="submit" className="rcp-primary" disabled={!draft.name.trim()}>
                {editing ? "Save changes" : "Save recipe"}
              </button>
              {editing || draft.name ? (
                <button
                  type="button"
                  className="rcp-quiet"
                  onClick={() => {
                    setEditing(null);
                    setDraft(EMPTY);
                  }}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        ) : (
          <div className="rcp-pane">
            <textarea className="rcp-paste" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste the recipe JSON Claude gave you for your queued links" aria-label="Pasted recipes" />
            <div className="rcp-actions">
              <button type="button" className="rcp-primary" disabled={!paste.trim()} onClick={readPaste}>
                Read
              </button>
            </div>
          </div>
        )}
        {note ? <p className={`rcp-note is-${note.tone}`}>{note.text}</p> : null}
      </section>

      {previews.map((p, i) => (
        <article key={`${p.name}-${i}`} className="rcp-preview">
          <header>
            <b>New recipe</b>
            <button type="button" className="rcp-primary" onClick={() => savePreview(p)}>
              Save to Recipes
            </button>
            <button type="button" className="rcp-quiet" onClick={() => setPreviews((all) => all.filter((x) => x !== p))}>
              Discard
            </button>
          </header>
          <RecipeReader recipe={{ ...p, id: "preview" }} inventory={s.inventory} />
        </article>
      ))}

      {show === "queue" || counts.queue ? (
        <section className="rcp-queue" data-testid="recipe-queue">
          <header>
            <b>Queue</b>
            <span>{counts.queue}</span>
            <p>Links waiting to be read. Try again later, or copy them for Claude and paste the answer under Paste recipes.</p>
            <div className="rcp-actions">
              <button type="button" className="rcp-quiet" disabled={!counts.queue || !!retrying} onClick={() => void retryAll()}>
                <RotateCw className="size-4" /> Try all again
              </button>
              <button type="button" className="rcp-quiet" disabled={!counts.queue} onClick={() => void copyForClaude()}>
                <Clipboard className="size-4" /> Copy for Claude
              </button>
            </div>
          </header>
          {s.recipeQueue.length ? (
            s.recipeQueue.map((row) => (
              <div key={row.id} className="rcp-qrow">
                <a href={row.url} target="_blank" rel="noreferrer noopener">
                  <b>{siteName(row.url)}</b>
                  <small>{row.url.replace(/^https?:\/\/(www\.)?[^/]+/, "") || "/"}</small>
                </a>
                <small className="rcp-qerr">{row.error ? `${row.error}${row.tries > 1 ? ` (${row.tries} tries)` : ""}` : `Queued ${row.addedAt}`}</small>
                <button type="button" aria-label="Try again" disabled={retrying === row.id} onClick={() => void retry(row)}>
                  {retrying === row.id ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />}
                </button>
                <button type="button" aria-label="Remove from queue" onClick={() => s.removeRecipeLink(row.id)}>
                  <X className="size-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="rcp-empty">Nothing waiting.</p>
          )}
        </section>
      ) : null}

      <div className="inv-bar">
        <label className="inv-search">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipes or ingredients" aria-label="Search recipes" />
        </label>
        <div className="inv-chips">
          {tagCounts.map(([t, n]) => (
            <button key={t} type="button" className="inv-chip tone-plain" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>
              {t} <small>{n}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="rcp-list">
        {list.length ? (
          list.map((r) => {
            const lines = ingredientLines(r);
            const have = lines.filter((l) => inventoryMatch(l, s.inventory)).length;
            const isOpen = open === r.id;
            const origin = recipeOrigin(r);
            return (
              <article key={r.id} className={`rcp-item${isOpen ? " is-open" : ""}`}>
                <div className="rcp-row">
                  <button type="button" className="rcp-fav" aria-label={r.favorite ? "Unstar" : "Star"} aria-pressed={!!r.favorite} onClick={() => s.updateRecipe(r.id, { favorite: !r.favorite })}>
                    <Star className="size-4" />
                  </button>
                  <button type="button" className="rcp-open" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
                    {r.image ? <img src={r.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className={`rcp-thumb o-${origin}`}><ChefHat className="size-4" /></span>}
                    <span className="rcp-title">
                      <b>{r.name}</b>
                      <small>
                        <i className={`rcp-origin o-${origin}`}>{ORIGIN_LABEL[origin]}</i>
                        {r.site ? ` ${r.site}` : ""}
                        {r.minutes ? ` · ${r.minutes} min` : ""}
                        {r.servings ? ` · ${r.servings}` : ""}
                      </small>
                    </span>
                    <span className={`rcp-have${lines.length && have === lines.length ? " is-all" : ""}`}>
                      {have}/{lines.length} <small>on hand</small>
                    </span>
                  </button>
                </div>
                {isOpen ? (
                  <div className="rcp-body">
                    <RecipeReader recipe={r} inventory={s.inventory} />
                    <RecipeActions recipe={r} onEdit={() => startEdit(r)} onDeleted={() => setOpen(null)} />
                  </div>
                ) : null}
              </article>
            );
          })
        ) : (
          <p className="rcp-empty">{s.recipes.length ? "No recipes match. Clear the search or a filter." : "No recipes yet. Paste a link or write one above."}</p>
        )}
      </div>

      <Bookmarklet />
    </div>
  );
}

function RecipeReader({ recipe: r, inventory }: { recipe: Recipe; inventory: InventoryItem[] }) {
  const lines = ingredientLines(r);
  const swaps = meatSwaps(lines);
  let n = 0;
  return (
    <div className="rcp-reader">
      <div className="rcp-meta">
        {r.image ? <img src={r.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}
        <div>
          <h3>{r.name}</h3>
          <p>
            {[r.minutes ? `${r.minutes} min` : "", r.servings ?? "", r.noCook ? "No cook" : ""].filter(Boolean).join(" · ")}
            {r.sourceUrl ? (
              <>
                {" "}
                <a href={r.sourceUrl} target="_blank" rel="noreferrer noopener">
                  {r.site ?? "Original"} <ExternalLink className="inline size-3" />
                </a>
              </>
            ) : null}
          </p>
          {r.note ? <p className="rcp-desc">{r.note}</p> : null}
          {swaps.length ? <p className="rcp-swap">Uses {swaps.join(", ")}. Swap in chicken?</p> : null}
        </div>
      </div>
      <div className="rcp-cols">
        <div>
          <h4>Ingredients</h4>
          <ul className="rcp-ings">
            {lines.map((line, i) => {
              const match = inventoryMatch(line, inventory);
              return (
                <li key={`${line}-${i}`} data-have={!!match} title={match ? `In inventory: ${match.name}` : "Not in inventory"}>
                  {line}
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h4>Steps</h4>
          {r.steps.length ? (
            <ol className="rcp-steps">
              {r.steps.map((step, i) =>
                step.startsWith("# ") ? (
                  <li key={i} className="rcp-section">
                    {step.slice(2)}
                  </li>
                ) : (
                  <li key={i} data-n={(n += 1)}>
                    {step}
                  </li>
                ),
              )}
            </ol>
          ) : (
            <p className="rcp-empty">No steps saved.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function RecipeActions({ recipe: r, onEdit, onDeleted }: { recipe: Recipe; onEdit: () => void; onDeleted: () => void }) {
  const s = useDaylight();
  const [confirm, setConfirm] = useState(false);
  const lines = ingredientLines(r);
  const matches = lines.map((l) => inventoryMatch(l, s.inventory));
  const inOptions = s.savedMeals.some((m) => m.recipeId === r.id);
  // Bare names ("chicken breasts"), not full lines, so Shopping and Food options read cleanly.
  const bare = (l: string) => (r.ingredients?.length ? ingredientCore(l) || l : l);
  const missing = [...new Set(lines.filter((_, i) => !matches[i]).map(bare))];
  return (
    <div className="rcp-actions rcp-bar">
      <button
        type="button"
        className="rcp-primary"
        disabled={inOptions}
        onClick={() => {
          // Food options check stock by name, so use the inventory row's name where one matched.
          s.recipeToMeal(r.id, [...new Set(lines.map((l, i) => matches[i]?.name ?? bare(l)))]);
          s.showToast("Added to Food options");
        }}
      >
        {inOptions ? "In Food options ✓" : <><Plus className="size-4" /> Add to Food options</>}
      </button>
      <button
        type="button"
        className="rcp-quiet"
        disabled={!missing.length}
        onClick={() => {
          const added = s.addMissingToShopping(missing);
          s.showToast(added ? `Added ${added} to Shopping` : "Already on the list");
        }}
      >
        <ShoppingCart className="size-4" /> Missing to Shopping{missing.length ? ` · ${missing.length}` : ""}
      </button>
      <button type="button" className="rcp-quiet" onClick={onEdit}>
        <PenLine className="size-4" /> Edit
      </button>
      <button
        type="button"
        className={`rcp-quiet${confirm ? " is-danger" : ""}`}
        onClick={() => {
          if (!confirm) return setConfirm(true);
          s.removeRecipe(r.id);
          onDeleted();
        }}
        onBlur={() => setConfirm(false)}
      >
        <Trash2 className="size-4" /> {confirm ? "Tap again to delete" : "Delete"}
      </button>
    </div>
  );
}

/** Drag-to-bookmarks button for sites that block the reader. React won't render a javascript: href, so it is set after mount. */
function Bookmarklet() {
  const ref = useRef<HTMLAnchorElement>(null);
  const [code, setCode] = useState("");
  useEffect(() => {
    const c = bookmarkletCode(`${location.origin}${location.pathname}`);
    setCode(c);
    ref.current?.setAttribute("href", c);
  }, []);
  return (
    <details className="rcp-bm">
      <summary>
        <BookOpen className="inline size-4" /> Site won't share its recipe? Use the “Save to Body” bookmark
      </summary>
      <p>
        On a computer, drag this to your bookmarks bar: <a ref={ref} className="rcp-bm-link" onClick={(e) => e.preventDefault()}>Save to Body</a>. On a recipe page, click it and the recipe opens here, ready to save.
      </p>
      <p>
        On iPhone: bookmark any page, edit the bookmark, and replace its address with this code.{" "}
        <button
          type="button"
          className="rcp-quiet"
          disabled={!code}
          onClick={() => {
            void navigator.clipboard.writeText(code);
            useDaylight.getState().showToast("Bookmark code copied");
          }}
        >
          <Clipboard className="size-4" /> Copy bookmark code
        </button>
      </p>
    </details>
  );
}
