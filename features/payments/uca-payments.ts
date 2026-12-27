import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Platby přes Universal Payments v UCA (docs/PAYMENTS.md v jeho repozitáři). Soubor je ve všech projektech stejný, zdroj je starter.
// Projekt určuje službu a cenu, UCA drží objednávku a potvrdí ji. Zůstatky VCZK vede DemoÚčet.cz, projekt je nikdy nevidí.
// Volejte jen ze serveru. Cenu nikdy neberte z prohlížeče.

/** CZK = skutečné koruny převodem. VCZK = virtuální měna z DemoÚčet.cz, ne peníze. Kurz mezi nimi neexistuje. */
export type Currency = "CZK" | "VCZK";
export type Order = {
  id: string;
  external_id: string;
  status: "pending" | "paid" | "expired" | "cancelled";
  /** V haléřích, 100 000 VCZK = 10000000. */
  amount: number;
  currency: Currency;
  purpose: string;
  service: string | null;
  subject: string | null;
  metadata: Record<string, unknown> | null;
  expires_at: string | null;
  paid_at: string | null;
  /** Jen VCZK: stránka, kde plátce platbu zkontroluje a potvrdí. */
  checkout_url?: string;
  /** Jen čekající platba v CZK. */
  bank_transfer?: { account_number: string; variable_symbol: string; amount: string; message: string };
  qr?: { svg: string };
};
export type NewOrder = {
  /** Vlastní číslo objednávky. Stejné číslo a údaje vrátí stejnou objednávku, dvojklik proto nezaloží dvě. */
  external_id: string;
  amount: number;
  currency: Currency;
  /** Co plátce kupuje. Uvidí to na platební stránce. */
  purpose: string;
  /** Kód služby a koho se týká. Podle nich jde zaplacené služby vypsat i bez vlastní databáze. */
  service: string;
  subject: string;
  /** Jen https adresa na doméně, kam UCA posílá webhooky. */
  return_url?: string;
  expires_in_days?: number;
  metadata?: Record<string, string | number>;
};

export class PaymentsError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, status = 0) {
    super(`Platby UCA: ${code}`);
    this.name = "PaymentsError";
    this.code = code;
    this.status = status;
  }
}

export const paymentsConfigured = () => Boolean(process.env.UCA_PAYMENTS_TOKEN);

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = process.env.UCA_PAYMENTS_TOKEN;
  if (!token) throw new PaymentsError("not_configured");
  let response: Response;
  try {
    response = await fetch(`${process.env.UCA_BASE_URL || "https://content-api.darbujan.com"}/api/v1/payments/${path}`, {
      cache: init.next ? undefined : "no-store", signal: AbortSignal.timeout(8000), ...init, headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" },
    });
  } catch {
    throw new PaymentsError("unavailable");
  }
  const body = (await response.json().catch(() => null)) as (T & { error?: { code?: string } }) | null;
  if (!response.ok || !body) throw new PaymentsError(body?.error?.code ?? "unavailable", response.status);
  return body;
}

/** Založí objednávku, nebo vrátí tu, která už pod stejným `external_id` existuje. */
export const createOrder = async (order: NewOrder): Promise<Order> => (await call<{ data: Order }>("orders", { method: "POST", body: JSON.stringify(order) })).data;

export const getOrder = async (id: string): Promise<Order> => (await call<{ data: Order }>(`orders/${encodeURIComponent(id)}`)).data;

/** Všechny zaplacené objednávky služby od nejstarší. `next` je nastavení cache z Next.js, bez něj se čte vždy čerstvý stav. */
export async function listPaidOrders(filter: { service: string; subject?: string }, next?: NextFetchRequestConfig): Promise<Order[]> {
  const orders: Order[] = [];
  let after: string | null = null;
  do {
    const query = new URLSearchParams({ ...filter, status: "paid", limit: "500", ...(after && { after }) });
    const page: { data: Order[]; next_after: string | null } = await call(`orders?${query}`, next && { next });
    orders.push(...page.data);
    after = page.next_after;
  } while (after);
  return orders;
}

/** Zapnuté způsoby platby. Zobrazujte jen ty, které tu jsou a mají u služby cenu. */
export const availableCurrencies = async (): Promise<Currency[]> =>
  (await call<{ data: { currency: Currency; available: boolean }[] }>("methods")).data.filter((method) => method.available).map((method) => method.currency);

/**
 * Do kdy platí služba na čas, spočítané jen ze zaplacených objednávek (od nejstarší). Další nákup prodlouží běžící období.
 * Opakované potvrzení téže objednávky nic nezmění, protože je v seznamu jednou. Konec nastane sám, bez plánované úlohy.
 */
export function paidUntil(orders: readonly Pick<Order, "paid_at" | "metadata">[], defaultHours: number): Date | null {
  let until = 0;
  for (const order of [...orders].sort((a, b) => Date.parse(a.paid_at ?? "") - Date.parse(b.paid_at ?? ""))) {
    if (!order.paid_at) continue;
    // Délka se ukládá k objednávce, pozdější změna nabídky proto nezmění to, co už si někdo koupil.
    const hours = Number(order.metadata?.hours) || defaultHours;
    until = Math.max(until, Date.parse(order.paid_at)) + hours * 3_600_000;
  }
  return until ? new Date(until) : null;
}

/** Ověří podpis webhooku `payment.paid` a vrátí objednávku. null = zpráva není z UCA nebo je starší než 5 minut, odpovězte 401. */
export function readPaymentWebhook(rawBody: string, signature: string | null): Order | null {
  const secret = process.env.UCA_PAYMENTS_WEBHOOK_SECRET;
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(signature ?? "");
  if (!secret || !match || Math.abs(Date.now() / 1000 - Number(match[1])) > 300) return null;
  const expected = createHmac("sha256", secret).update(`${match[1]}.${rawBody}`).digest();
  if (!timingSafeEqual(expected, Buffer.from(match[2], "hex"))) return null;
  const event = JSON.parse(rawBody) as { type?: string; data?: { order?: Order } };
  return event.type === "payment.paid" && event.data?.order?.status === "paid" ? event.data.order : null;
}
