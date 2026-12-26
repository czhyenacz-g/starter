/**
 * Sdílení zveřejněného obsahu na sociální sítě přes UCA Social. Jediná povolená cesta: projekt předá, co zveřejnil,
 * a UCA vyřeší text, sítě, čas, opakování i duplicity. Token sítě sem nikdy nepatří. Postup: features/social/README.md.
 *
 * Volá se z hodinového cronu se všemi čerstvými položkami. Opakované volání je bezpečné, UCA pozná položku podle id.
 */
export type ShareItem = {
  /** Stálé ID, např. slug. Po zveřejnění se nesmí měnit. */
  id: string;
  title: string;
  perex: string;
  /** Veřejná adresa bez UTM. Náhled si síť vezme z OG značek stránky. */
  url: string;
  image?: string;
  /** Datum prvního zveřejnění (ISO), ne poslední úpravy. */
  publishedAt: string;
  /** Vlastní text místo titulku a perexu. */
  text?: string;
  /** false = tuhle položku nesdílet. Výchozí je sdílet. */
  share?: boolean;
};
export type ShareConfig = {
  brand: string;
  format: string;
  /** Den zapojení projektu. Starší obsah se nikdy nesdílí. */
  since: string;
  token?: string;
  baseUrl?: string;
  now?: Date;
  fetch?: typeof fetch;
};
export type ShareResult = { id: string; status: string };

const DAY = 86_400_000;
/** UCA starší obsah odmítne, proto ho ani neposíláme. */
const MAX_AGE_DAYS = 3;

export function dueItems(items: readonly ShareItem[], since: string, now = new Date()): ShareItem[] {
  return items.filter((item) => {
    const at = Date.parse(item.publishedAt);
    return item.share !== false && at >= Date.parse(since) && at <= now.getTime() && now.getTime() - at < MAX_AGE_DAYS * DAY;
  });
}

/** Nikdy nevyhodí výjimku: výpadek UCA nesmí ohrozit web a příští běh to zkusí znovu. */
export async function shareToUca(items: readonly ShareItem[], config: ShareConfig): Promise<ShareResult[]> {
  const token = config.token ?? process.env.UCA_SOCIAL_TOKEN;
  if (!token) return [{ id: "-", status: "vypnuto: chybí UCA_SOCIAL_TOKEN" }];
  const base = (config.baseUrl ?? process.env.UCA_BASE_URL ?? "https://content-api.darbujan.com").replace(/\/+$/, "");
  const results: ShareResult[] = [];
  const due = dueItems(items, config.since, config.now);
  if (!due.length) {
    // Není co sdílet, aspoň se ověří spojení a token. Chyba se tak ukáže dřív než u prvního článku.
    try {
      const response = await (config.fetch ?? fetch)(`${base}/api/v1/social/brands`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
      return [{ id: "-", status: response.ok ? "připojeno, nic nového" : `chyba ${response.status}` }];
    } catch (error) {
      return [{ id: "-", status: `chyba ${error instanceof Error ? error.name : "spojení"}` }];
    }
  }
  for (const item of due) {
    try {
      const response = await (config.fetch ?? fetch)(`${base}/api/v1/social/posts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          brand: config.brand,
          format: config.format,
          dedupe_key: `${config.format}:${item.id}`,
          subject_key: `${config.format}:${item.id}`,
          title: item.title.slice(0, 190),
          perex: item.perex.slice(0, 2000),
          ...(item.text && { text: item.text }),
          link: item.url,
          ...(item.image && { media: [{ url: item.image }] }),
          approved_content: { published_at: item.publishedAt },
        }),
      });
      const json = (await response.json().catch(() => null)) as { data?: { status?: string }; error?: { code?: string } } | null;
      results.push({ id: item.id, status: response.ok ? (json?.data?.status ?? "ok") : `chyba ${response.status} ${json?.error?.code ?? ""}`.trim() });
    } catch (error) {
      results.push({ id: item.id, status: `chyba ${error instanceof Error ? error.name : "spojení"}` });
    }
  }
  return results;
}

/** Hotová obsluha pro app/api/cron/social/route.ts. Vercel posílá CRON_SECRET v hlavičce Authorization. */
export async function handleShareCron(request: Request, load: () => Promise<ShareItem[]> | ShareItem[], config: ShareConfig): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const results = await shareToUca(await load(), config);
  const failed = results.filter((r) => r.status.startsWith("chyba"));
  if (failed.length) console.error("UCA Social:", failed.map((r) => `${r.id} ${r.status}`).join(", "));
  return Response.json({ results }, { status: failed.length ? 502 : 200 });
}
