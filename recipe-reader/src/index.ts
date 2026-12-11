/**
 * recipe-reader: fetches one recipe page and returns only its parsed recipe
 * (name, ingredients, steps…) from the page's schema.org JSON-LD. Never returns
 * the page itself, so it is not a general proxy.
 *
 * Locked down:
 * - only GET /read?url=… from Body's own origins (CORS + Origin check);
 * - only public http(s) pages on the default port, no IP addresses or local names;
 * - 12 s timeout, 5 MB page cap, results cached for a day.
 */
import { cleanUrl, parseRecipeHtml } from "../../src/lib/daylight/recipes";

const ALLOWED = [/^https:\/\/randymcfarland1227-wq\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const MAX_BYTES = 5 * 1024 * 1024;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function json(body: unknown, status: number, origin: string | null): Response {
  const headers: Record<string, string> = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
  if (origin) Object.assign(headers, { "access-control-allow-origin": origin, vary: "Origin" });
  return new Response(JSON.stringify(body), { status, headers });
}

/** Public web hosts only. */
export function allowedTarget(raw: string): URL | null {
  const clean = cleanUrl(raw);
  if (!clean) return null;
  const u = new URL(clean);
  const host = u.hostname.toLowerCase();
  if (u.username || u.password || u.port) return null;
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|arpa|test|invalid|workers\.dev)$/.test(host)) return null;
  return u;
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(Math.min(size, MAX_BYTES));
  let at = 0;
  for (const c of chunks) {
    all.set(c.subarray(0, all.length - at), at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

export default {
  async fetch(request: Request, _env: unknown, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const originHeader = request.headers.get("origin");
    const origin = originHeader && ALLOWED.some((re) => re.test(originHeader)) ? originHeader : null;
    if (request.method === "OPTIONS") {
      if (!origin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: { "access-control-allow-origin": origin, "access-control-allow-methods": "GET", "access-control-max-age": "86400", vary: "Origin" } });
    }
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/read") return json({ ok: false, error: "Not found." }, 404, origin);
    if (!origin) return json({ ok: false, error: "Not allowed." }, 403, null);

    const target = allowedTarget(url.searchParams.get("url") ?? "");
    if (!target) return json({ ok: false, error: "That isn't a public web link." }, 400, origin);

    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`https://recipe-reader.cache/${encodeURIComponent(target.toString())}`);
    const hit = await cache.match(key);
    if (hit) return json(await hit.json(), 200, origin);

    let res: Response;
    try {
      res = await fetch(target.toString(), {
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en;q=0.9" },
        redirect: "follow",
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      return json({ ok: false, error: "The site didn't answer." }, 200, origin);
    }
    if (res.status === 403 || res.status === 429 || res.status === 503) return json({ ok: false, error: "The site blocks recipe readers." }, 200, origin);
    if (!res.ok) return json({ ok: false, error: `The site answered ${res.status}.` }, 200, origin);
    if (!/html|xml/i.test(res.headers.get("content-type") ?? "html")) return json({ ok: false, error: "That link isn't a web page." }, 200, origin);

    const recipe = parseRecipeHtml(await readCapped(res), target.toString());
    if (!recipe) return json({ ok: false, error: "No recipe card found on that page." }, 200, origin);
    const body = { ok: true, recipe };
    ctx.waitUntil(cache.put(key, new Response(JSON.stringify(body), { headers: { "cache-control": "max-age=86400" } })));
    return json(body, 200, origin);
  },
};
