import {
  ChevronDown,
  MoreHorizontal,
  Package,
  PauseCircle,
  Plus,
  Refrigerator,
  Search,
  Snowflake,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  FOOD_CATEGORIES,
  STORAGE_AREAS,
  foodCategory,
  isStaple,
  isPaused,
  PAUSED,
  onShoppingList,
  storageArea,
} from "@/lib/daylight/kitchen";
import { isUseSoon } from "@/lib/daylight/foodplan";
import { localDate } from "@/lib/daylight/dates";
import { useDaylight } from "@/lib/daylight/store";
import type { InventoryItem, InventoryStatus } from "@/lib/daylight/types";

type GroupBy = "area" | "category" | "status" | "none";
type SortBy = "name" | "stock" | "useBy" | "category" | "area";
type Tile = "all" | "soon" | "low" | "out" | "check" | "staple";

const STATUSES: InventoryStatus[] = ["fine", "use_soon", "use_first", "low", "out", "check_amount"];
const SHORT: Record<InventoryStatus, string> = {
  fine: "In stock",
  use_soon: "Use soon",
  use_first: "Use first",
  low: "Low",
  out: "Out",
  check_amount: "Check",
};
/** Worst first, so "Stock" sort and "Stock" grouping put problems on top. */
const STOCK_ORDER: Record<InventoryStatus, number> = {
  out: 0,
  low: 1,
  use_first: 2,
  use_soon: 3,
  check_amount: 4,
  fine: 5,
};
const STATUS_TONE: Record<InventoryStatus, string> = {
  fine: "ok",
  use_soon: "soon",
  use_first: "soon",
  low: "low",
  out: "out",
  check_amount: "check",
};
const AREA_TONE: Record<string, string> = { Fridge: "fridge", Freezer: "freezer", Pantry: "pantry" };
/** One color per category: on sub-headers inside a storage group and on Category groups. */
const CATEGORY_TONE: Record<string, string> = {
  Protein: "protein",
  Dairy: "dairy",
  Produce: "produce",
  "Grains & starches": "grains",
  "Sauces & condiments": "sauces",
  Seasonings: "seasonings",
  "Baking & breakfast": "baking",
  "Snacks & other": "snacks",
};
const categoryTone = (category: string) => CATEGORY_TONE[category] ?? "plain";
/** Split a storage group by category: Pantry › Seasonings, Pantry › Baking & breakfast… */
function byCategory(items: InventoryItem[]) {
  const known = FOOD_CATEGORIES.filter((c) => items.some((i) => foodCategory(i) === c));
  const custom = [...new Set(items.map(foodCategory))]
    .filter((c) => !FOOD_CATEGORIES.includes(c))
    .sort((a, b) => a.localeCompare(b));
  return [...known, ...custom].map((key) => ({
    key,
    items: items.filter((i) => foodCategory(i) === key),
  }));
}
const PREFS_KEY = "daylight.inventoryView.v1";

function loadPrefs(): { groupBy: GroupBy; sortBy: SortBy } {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    return { groupBy: raw.groupBy ?? "area", sortBy: raw.sortBy ?? "name" };
  } catch {
    return { groupBy: "area", sortBy: "name" };
  }
}

function shortDate(iso?: string) {
  if (!iso) return "";
  const [, m, d] = iso.split("-").map(Number);
  return `${m}/${d}`;
}

export function KitchenInventory() {
  const s = useDaylight();
  const today = localDate();
  const [q, setQ] = useState("");
  const [tile, setTile] = useState<Tile>("all");
  const [area, setArea] = useState("all");
  const [{ groupBy, sortBy }, setPrefs] = useState(loadPrefs);
  const [folded, setFolded] = useState<Record<string, boolean>>({});
  const [name, setName] = useState("");
  const [location, setLocation] = useState("Fridge");
  const [quantity, setQuantity] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ groupBy, sortBy }));
    } catch {
      /* private window: just don't remember */
    }
  }, [groupBy, sortBy]);

  const inv = s.inventory.filter((i) => !isPaused(i));
  const paused = s.inventory
    .filter(isPaused)
    .filter((i) => !q.trim() || `${i.name} ${foodCategory(i)} ${i.notes}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const [shelfOpen, setShelfOpen] = useState(true);
  const allAreas = [...new Set([...STORAGE_AREAS, ...inv.map(storageArea)])];
  const counts = {
    all: inv.length,
    soon: inv.filter((i) => isUseSoon(i, today)).length,
    low: inv.filter((i) => i.status === "low").length,
    out: inv.filter((i) => i.status === "out").length,
    check: inv.filter((i) => i.status === "check_amount" || !i.quantity.trim()).length,
    staple: inv.filter((i) => i.cadence === "staple").length,
  };
  const matchTile = (i: InventoryItem) =>
    tile === "all" ||
    (tile === "soon" && isUseSoon(i, today)) ||
    (tile === "low" && i.status === "low") ||
    (tile === "out" && i.status === "out") ||
    (tile === "check" && (i.status === "check_amount" || !i.quantity.trim())) ||
    (tile === "staple" && i.cadence === "staple");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = inv.filter(
      (i) =>
        (!needle ||
          `${i.name} ${foodCategory(i)} ${storageArea(i)} ${i.notes}`
            .toLowerCase()
            .includes(needle)) &&
        (area === "all" || storageArea(i) === area) &&
        matchTile(i),
    );
    const byName = (a: InventoryItem, b: InventoryItem) => a.name.localeCompare(b.name);
    const cmp: Record<SortBy, (a: InventoryItem, b: InventoryItem) => number> = {
      name: byName,
      stock: (a, b) => STOCK_ORDER[a.status] - STOCK_ORDER[b.status] || byName(a, b),
      useBy: (a, b) => (a.useBy ?? "9999").localeCompare(b.useBy ?? "9999") || byName(a, b),
      category: (a, b) => foodCategory(a).localeCompare(foodCategory(b)) || byName(a, b),
      area: (a, b) => storageArea(a).localeCompare(storageArea(b)) || byName(a, b),
    };
    return [...list].sort(cmp[sortBy]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv, q, area, tile, sortBy, today]);

  const groups = useMemo(() => {
    if (groupBy === "none") return [{ key: "All items", tone: "plain", items: rows }];
    const keyOf = (i: InventoryItem) =>
      groupBy === "area" ? storageArea(i) : groupBy === "category" ? foodCategory(i) : i.status;
    const order =
      groupBy === "area"
        ? allAreas
        : groupBy === "category"
          ? [...new Set([...FOOD_CATEGORIES, ...rows.map(foodCategory)])]
          : [...STATUSES].sort((a, b) => STOCK_ORDER[a] - STOCK_ORDER[b]);
    return order
      .map((key) => ({
        key,
        tone:
          groupBy === "area"
            ? (AREA_TONE[key] ?? "plain")
            : groupBy === "status"
              ? STATUS_TONE[key as InventoryStatus]
              : groupBy === "category"
                ? categoryTone(key)
                : "plain",
        items: rows.filter((i) => keyOf(i) === key),
      }))
      .filter((g) => g.items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, groupBy, inv]);

  const tiles: { id: Tile; label: string; tone: string }[] = [
    { id: "all", label: "All items", tone: "plain" },
    { id: "soon", label: "Use soon", tone: "soon" },
    { id: "low", label: "Low", tone: "low" },
    { id: "out", label: "Out", tone: "out" },
    { id: "check", label: "Check amount", tone: "check" },
    { id: "staple", label: "Staples", tone: "ok" },
  ];
  const filtered = Boolean(q.trim() || area !== "all" || tile !== "all");

  return (
    <div className="inv">
      <div className="inv-tiles" role="group" aria-label="Inventory summary filters">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`inv-tile tone-${t.tone}`}
            aria-pressed={tile === t.id}
            onClick={() => setTile(tile === t.id && t.id !== "all" ? "all" : t.id)}
          >
            <b>{counts[t.id]}</b>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="inv-bar">
        <label className="inv-search">
          <Search className="size-4" />
          <input
            aria-label="Search inventory"
            placeholder="Search items, notes, category"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q ? (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")}>
              <X className="size-4" />
            </button>
          ) : null}
        </label>
        <div className="inv-chips" role="group" aria-label="Storage area">
          {["all", ...allAreas].map((a) => {
            const Icon = a === "Fridge" ? Refrigerator : a === "Freezer" ? Snowflake : Package;
            const n = a === "all" ? inv.length : inv.filter((i) => storageArea(i) === a).length;
            return (
              <button
                key={a}
                type="button"
                className={`inv-chip tone-${AREA_TONE[a] ?? "plain"}`}
                aria-pressed={area === a}
                onClick={() => setArea(a)}
              >
                {a === "all" ? null : <Icon className="size-3.5" />}
                {a === "all" ? "Everywhere" : a}
                <small>{n}</small>
              </button>
            );
          })}
        </div>
        <div className="inv-view">
          <label>
            Group
            <select
              className="inv-select"
              aria-label="Group inventory by"
              value={groupBy}
              onChange={(e) => setPrefs({ groupBy: e.target.value as GroupBy, sortBy })}
            >
              <option value="area">Storage</option>
              <option value="category">Category</option>
              <option value="status">Stock</option>
              <option value="none">No groups</option>
            </select>
          </label>
          <label>
            Sort
            <select
              className="inv-select"
              aria-label="Sort inventory by"
              value={sortBy}
              onChange={(e) => setPrefs({ groupBy, sortBy: e.target.value as SortBy })}
            >
              <option value="name">Name A–Z</option>
              <option value="stock">Stock, worst first</option>
              <option value="useBy">Use by, soonest</option>
              <option value="category">Category</option>
              <option value="area">Storage</option>
            </select>
          </label>
        </div>
      </div>

      <form
        className="inv-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          s.addInventory(name, { quantity, storageLocation: location });
          s.showToast(`Added ${name.trim()} to ${location}`);
          setName("");
          setQuantity("");
        }}
      >
        <Plus className="size-4 shrink-0" />
        <input
          aria-label="New inventory ingredient"
          placeholder="Add an item…"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          aria-label="New inventory amount"
          placeholder="Amount"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <select
          aria-label="New inventory storage"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        >
          {STORAGE_AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button type="submit" disabled={!name.trim()}>
          Add
        </button>
      </form>

      {groups.length ? (
        <div className="inv-groups">
          {groups.map((g, gi) => {
            const open = !folded[g.key];
            const issues = g.items.filter((i) => ["low", "out"].includes(i.status)).length;
            const label =
              groupBy === "status" ? SHORT[g.key as InventoryStatus] : g.key;
            // Storage groups always show their categories as sub-headers; nothing to open.
            const subs = groupBy === "area" ? byCategory(g.items) : null;
            const rows = (items: InventoryItem[], showCategory: boolean) =>
              items.map((item) => (
                <InventoryRow
                  key={item.id}
                  item={item}
                  today={today}
                  showCategory={showCategory}
                  listed={onShoppingList(item.name, s.shopping)}
                />
              ));
            return (
              <section key={g.key} className={`inv-group tone-${g.tone}`}>
                {groupBy === "none" ? null : (
                  <button
                    type="button"
                    className="inv-group-head"
                    aria-expanded={open}
                    onClick={() => setFolded({ ...folded, [g.key]: open })}
                  >
                    <b>{label}</b>
                    <span>{g.items.length}</span>
                    {issues && groupBy !== "status" ? (
                      <em>{issues} low/out</em>
                    ) : null}
                    <ChevronDown
                      className="size-4 ml-auto"
                      style={{ transform: open ? undefined : "rotate(-90deg)" }}
                    />
                  </button>
                )}
                {open ? (
                  <>
                    {gi === 0 ? <ColumnHead /> : null}
                    {subs
                      ? subs.map((sub) => {
                          const subIssues = sub.items.filter((i) =>
                            ["low", "out"].includes(i.status),
                          ).length;
                          return (
                            <div key={sub.key} className={`inv-sub tone-${categoryTone(sub.key)}`}>
                              <div className="inv-sub-head">
                                <b>{sub.key}</b>
                                <span>{sub.items.length}</span>
                                {subIssues ? <em>{subIssues} low/out</em> : null}
                              </div>
                              {rows(sub.items, false)}
                            </div>
                          );
                        })
                      : rows(g.items, groupBy !== "category")}
                  </>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : (
        <p className="inv-empty">
          {filtered ? "Nothing matches these filters." : "No items yet. Add one above."}
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setArea("all");
                setTile("all");
              }}
            >
              Clear filters
            </button>
          ) : null}
        </p>
      )}

      {paused.length || s.inventory.some(isPaused) ? (
        <section className="inv-shelf tone-check">
          <button
            type="button"
            className="inv-group-head"
            aria-expanded={shelfOpen}
            onClick={() => setShelfOpen(!shelfOpen)}
          >
            <b>Not now</b>
            <span>{s.inventory.filter(isPaused).length}</span>
            <em className="inv-shelf-note">Kept so you remember them. Not eating or buying these right now.</em>
            <ChevronDown
              className="size-4 ml-auto"
              style={{ transform: shelfOpen ? undefined : "rotate(-90deg)" }}
            />
          </button>
          {shelfOpen ? (
            <ul className="inv-shelf-list">
              {paused.map((item) => (
                <li key={item.id}>
                  <span className="min-w-0">
                    <b>{item.name}</b>
                    <small>
                      {[foodCategory(item), /^Carried from/i.test(item.notes.trim()) ? "" : item.notes]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="inv-link"
                    onClick={() => {
                      s.updateInventory(item.id, { cadence: "weekly" });
                      s.showToast(`${item.name} is back in your inventory`);
                    }}
                  >
                    Bring back
                  </button>
                </li>
              ))}
              {!paused.length ? <li className="inv-shelf-empty">Nothing here matches your search.</li> : null}
            </ul>
          ) : null}
        </section>
      ) : null}

      <datalist id="food-categories">
        {FOOD_CATEGORIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <p className="kitchen-help">
        Tap a number up top to filter. Low or out is only a reminder for rotating items. A staple
        (gold star) goes on your shopping list the moment you mark it out. Not eating something for
        a while? Open ⋯ and tap Not now: it moves to the Not now shelf at the bottom instead of
        being deleted.
      </p>
    </div>
  );
}

function ColumnHead() {
  return (
    <div className="inv-row inv-row-head" aria-hidden>
      <span>Item</span>
      <span>Amount</span>
      <span>Stock</span>
      <span>Where</span>
      <span>Use by</span>
      <span />
    </div>
  );
}

function InventoryRow({
  item,
  today,
  showCategory,
  listed,
}: {
  item: InventoryItem;
  today: string;
  showCategory: boolean;
  /** An unchecked row for this ingredient is on the shopping list. */
  listed: boolean;
}) {
  const s = useDaylight();
  const [more, setMore] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const staple = isStaple(item);
  // Imported rows carry a long boilerplate note; keep it in ⋯, show only real notes inline.
  const shownNote = /^Carried from/i.test(item.notes.trim()) ? "" : item.notes;
  const detail = [showCategory ? foodCategory(item) : "", shownNote].filter(Boolean);
  const due = !item.useBy ? "" : item.useBy <= today ? "past" : isUseSoon(item, today) ? "soon" : "";
  const setStatus = (status: InventoryStatus) => {
    if (s.updateInventory(item.id, { status }) === "add")
      s.showToast(`${item.name} is out — added to your shopping list`);
  };
  const toggleStaple = () => {
    if (s.updateInventory(item.id, { cadence: staple ? "weekly" : "staple" }) === "add")
      s.showToast(`${item.name} is out — added to your shopping list`);
  };
  return (
    <div className={`inv-item${more ? " is-open" : ""}`}>
      <div className="inv-row">
        <span className="inv-name">
          <button
            type="button"
            className={`inv-star${staple ? " on" : ""}`}
            aria-label={staple ? `${item.name} is a staple` : `Mark ${item.name} as a staple`}
            aria-pressed={staple}
            title="Staple: goes to shopping when it runs out"
            onClick={toggleStaple}
          >
            <Star className="size-4" />
          </button>
          <span className="min-w-0">
            <b>{item.name}</b>
            {detail.length || listed ? (
              <small title={item.notes || undefined}>
                {detail.join(" · ")}
                {detail.length && listed ? " · " : ""}
                {listed ? <span className="inv-listed">On shopping list</span> : null}
              </small>
            ) : null}
          </span>
        </span>
        <input
          className="inv-cell inv-amount"
          aria-label={`${item.name} quantity`}
          placeholder="—"
          value={item.quantity}
          onChange={(e) =>
            s.updateInventory(item.id, {
              quantity: e.target.value,
              status: e.target.value.trim()
                ? item.status === "check_amount"
                  ? "fine"
                  : item.status
                : "check_amount",
            })
          }
        />
        <select
          className={`inv-cell inv-pill tone-${STATUS_TONE[item.status]}`}
          aria-label={`${item.name} status`}
          value={item.status}
          onChange={(e) => setStatus(e.target.value as InventoryStatus)}
        >
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {SHORT[st]}
            </option>
          ))}
        </select>
        <select
          className="inv-cell inv-where"
          aria-label={`${item.name} storage`}
          value={storageArea(item)}
          onChange={(e) => s.updateInventory(item.id, { storageLocation: e.target.value })}
        >
          {[...new Set([...STORAGE_AREAS, storageArea(item)])].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <label className={`inv-cell inv-date${due ? ` due-${due}` : ""}`}>
          <span>{item.useBy ? shortDate(item.useBy) : "—"}</span>
          <input
            type="date"
            aria-label={`${item.name} use by`}
            value={item.useBy ?? ""}
            onChange={(e) => s.updateInventory(item.id, { useBy: e.target.value || undefined })}
          />
        </label>
        <button
          type="button"
          className="inv-more"
          aria-expanded={more}
          aria-label={`More for ${item.name}`}
          onClick={() => setMore(!more)}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </div>
      {more ? (
        <div className="inv-extra">
          <label>
            Name
            <input
              key={item.name}
              className="field"
              aria-label={`${item.name} name`}
              defaultValue={item.name}
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (next && next !== item.name) s.updateInventory(item.id, { name: next });
                else e.target.value = item.name;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  if (e.key === "Escape") e.currentTarget.value = item.name;
                  e.currentTarget.blur();
                }
              }}
            />
          </label>
          <label>
            Category
            <input
              key={item.category}
              className="field"
              aria-label={`${item.name} category`}
              list="food-categories"
              defaultValue={foodCategory(item)}
              onBlur={(e) => {
                if (e.target.value.trim())
                  s.updateInventory(item.id, { category: e.target.value.trim() });
                else e.target.value = foodCategory(item);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </label>
          <label>
            Notes
            <input
              className="field"
              aria-label={`${item.name} inventory notes`}
              value={item.notes}
              onChange={(e) => s.updateInventory(item.id, { notes: e.target.value })}
            />
          </label>
          <div className="inv-extra-actions">
            <button
              type="button"
              className={`inv-toggle${staple ? " on" : ""}`}
              aria-pressed={staple}
              onClick={toggleStaple}
            >
              <Star className="size-3.5" />
              Staple
            </button>
            <span className="inv-hint">
              {staple
                ? "Always restocked: goes to shopping when it runs out."
                : "Rotating: bought only when you add it."}
            </span>
            {item.useBy ? (
              <button
                type="button"
                className="inv-link"
                onClick={() => s.updateInventory(item.id, { useBy: undefined })}
              >
                Clear use-by date
              </button>
            ) : null}
            <button
              type="button"
              className="inv-toggle"
              title="Keep it on the Not now shelf instead of deleting it"
              onClick={() => {
                s.updateInventory(item.id, { cadence: PAUSED });
                s.showToast(`${item.name} moved to Not now`);
              }}
            >
              <PauseCircle className="size-3.5" />
              Not now
            </button>
            {confirmDelete ? (
              <span className="inv-confirm" role="group" aria-label={`Delete ${item.name}`}>
                Delete this item?
                <button
                  type="button"
                  className="inv-danger fill"
                  onClick={() => {
                    s.removeInventory(item.id);
                    s.showToast(`Deleted ${item.name}`);
                  }}
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  className="inv-link"
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="inv-danger inv-delete"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
