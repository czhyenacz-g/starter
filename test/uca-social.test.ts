import assert from "node:assert/strict";
import { test } from "node:test";
import { dueItems, handleShareCron, shareToUca, type ShareItem } from "../features/social/uca-social.ts";

const now = new Date("2027-01-10T12:00:00Z");
const item = (id: string, publishedAt: string, extra: Partial<ShareItem> = {}): ShareItem => ({ id, title: "Titulek", perex: "Perex", url: `https://web.cz/${id}`, publishedAt, ...extra });
const config = { brand: "web", format: "clanek", since: "2027-01-08", token: "tajny-token", now };

test("sdílí jen čerstvý obsah od zapojení, bez budoucího a vypnutého", () => {
  const items = [item("stary", "2027-01-07"), item("novy", "2027-01-09"), item("budouci", "2027-01-11"), item("vypnuty", "2027-01-09", { share: false }), item("nesmysl", "")];
  assert.deepEqual(dueItems(items, config.since, now).map((i) => i.id), ["novy"]);
});

test("předá schválený obsah a výpadek UCA nevyhodí výjimku", async () => {
  const bodies: Record<string, unknown>[] = [];
  const ok = (async (_url: string, init: RequestInit) => { bodies.push(JSON.parse(String(init.body))); return Response.json({ data: { status: "approved" } }, { status: 201 }); }) as unknown as typeof fetch;
  assert.deepEqual(await shareToUca([item("a", "2027-01-09")], { ...config, fetch: ok }), [{ id: "a", status: "approved" }]);
  assert.equal(bodies[0].dedupe_key, "clanek:a");
  assert.deepEqual(bodies[0].approved_content, { published_at: "2027-01-09" });
  const down = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
  assert.deepEqual(await shareToUca([item("a", "2027-01-09")], { ...config, fetch: down }), [{ id: "a", status: "chyba TypeError" }]);
});

test("cron bez tajného klíče neprojde", async () => {
  process.env.CRON_SECRET = "k";
  assert.equal((await handleShareCron(new Request("https://web.cz"), () => [], config)).status, 401);
  assert.equal((await handleShareCron(new Request("https://web.cz", { headers: { authorization: "Bearer k" } }), () => [], { ...config, fetch: (async () => Response.json({ data: [] })) as unknown as typeof fetch })).status, 200);
  // Neplatný token se pozná i bez nového obsahu.
  assert.equal((await handleShareCron(new Request("https://web.cz", { headers: { authorization: "Bearer k" } }), () => [], { ...config, fetch: (async () => new Response("", { status: 401 })) as unknown as typeof fetch })).status, 502);
});
