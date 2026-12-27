import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { availableCurrencies, createOrder, listPaidOrders, paidUntil, PaymentsError, readPaymentWebhook } from "../features/payments/uca-payments.ts";

const realFetch = globalThis.fetch;
let calls: { url: string; init: RequestInit }[] = [];
const respond = (...bodies: [number, unknown][]) => { globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); const [status, body] = bodies.shift()!; return Response.json(body, { status }); }) as typeof fetch; };
const order = { id: "pay_1", status: "paid", paid_at: "2027-01-01T10:00:00Z", metadata: { hours: 24 } };
const sign = (body: string, t = Math.floor(Date.now() / 1000), secret = "tajne") => `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

beforeEach(() => { calls = []; Object.assign(process.env, { UCA_BASE_URL: "https://uca.test", UCA_PAYMENTS_TOKEN: "token", UCA_PAYMENTS_WEBHOOK_SECRET: "tajne" }); });
afterEach(() => { globalThis.fetch = realFetch; });

test("objednávka: pošle údaje s tokenem, chyba nese kód", async () => {
  respond([201, { data: { id: "pay_1" } }], [503, { error: { code: "payments_disabled" } }]);
  const input = { external_id: "a", amount: 100, currency: "VCZK", purpose: "Služba", service: "s", subject: "x" } as const;
  assert.equal((await createOrder(input)).id, "pay_1");
  assert.deepEqual([calls[0].url, JSON.parse(String(calls[0].init.body)), (calls[0].init.headers as Record<string, string>).Authorization], ["https://uca.test/api/v1/payments/orders", input, "Bearer token"]);
  await assert.rejects(createOrder(input), (error: PaymentsError) => error.code === "payments_disabled" && error.status === 503);
  globalThis.fetch = (async () => { throw new TypeError("síť"); }) as typeof fetch;
  await assert.rejects(createOrder(input), (error: PaymentsError) => error.code === "unavailable");
  delete process.env.UCA_PAYMENTS_TOKEN;
  await assert.rejects(createOrder(input), (error: PaymentsError) => error.code === "not_configured");
});

test("seznam přečte všechny stránky, metody jen zapnuté", async () => {
  respond([200, { data: [{ id: "1" }], next_after: "pay_a" }], [200, { data: [{ id: "2" }], next_after: null }], [200, { data: [{ currency: "CZK", available: false }, { currency: "VCZK", available: true }] }]);
  assert.deepEqual((await listPaidOrders({ service: "s" })).map((o) => o.id), ["1", "2"]);
  assert.match(calls[1].url, /status=paid&limit=500&after=pay_a/);
  assert.deepEqual(await availableCurrencies(), ["VCZK"]);
});

test("služba na čas: další nákup prodlužuje, po konci začíná znovu", () => {
  const paid = (paid_at: string, hours?: number) => ({ paid_at, metadata: hours ? { hours } : null });
  assert.equal(paidUntil([], 24), null);
  assert.equal(paidUntil([paid("2027-01-01T20:00:00Z"), paid("2027-01-01T10:00:00Z")], 24)?.toISOString(), "2027-01-03T10:00:00.000Z");
  assert.equal(paidUntil([paid("2027-01-01T10:00:00Z", 24), paid("2027-01-05T10:00:00Z", 24)], 48)?.toISOString(), "2027-01-06T10:00:00.000Z");
});

test("webhook: projde jen platný a čerstvý podpis nezměněného těla", () => {
  const body = JSON.stringify({ type: "payment.paid", data: { order } });
  assert.equal(readPaymentWebhook(body, sign(body))?.id, "pay_1");
  for (const signature of [null, "", "t=1,v1=zz", sign(body, undefined, "jine"), sign(body, 1_000_000_000), sign(body + " ")]) assert.equal(readPaymentWebhook(body, signature), null);
  const pending = JSON.stringify({ type: "payment.paid", data: { order: { ...order, status: "pending" } } });
  assert.equal(readPaymentWebhook(pending, sign(pending)), null);
  delete process.env.UCA_PAYMENTS_WEBHOOK_SECRET;
  assert.equal(readPaymentWebhook(body, sign(body)), null);
});
