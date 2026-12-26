import assert from "node:assert/strict";
import { test } from "node:test";
import { sendMail } from "../features/mailer/send.ts";

const ENV = { UCA_BASE_URL: "https://uca.test", UCA_MAIL_TOKEN: "tajny-token" };
const mail = { kind: "login_link", to: "jana@example.com", lang: "cs", url: "https://a.cz/potvrdit#t=tajne", minutes: 15 } as const;

async function run(answers: (number | Error)[], env: Record<string, string> = ENV) {
  const real = { fetch: globalThis.fetch, error: console.error };
  const [sent, logged]: [Record<string, unknown>[], string[]] = [[], []];
  for (const k of Object.keys(ENV)) delete process.env[k];
  Object.assign(process.env, env);
  console.error = (...a: unknown[]) => { logged.push(a.join(" ")); };
  globalThis.fetch = (async (_: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    const next = answers.shift()!;
    if (next instanceof Error) throw next;
    return new Response("{}", { status: next });
  }) as never;
  try {
    return { ok: await sendMail(mail), sent, logged: logged.join("\n") };
  } finally {
    globalThis.fetch = real.fetch; console.error = real.error;
    for (const k of Object.keys(ENV)) delete process.env[k];
  }
}

test("bez nastavení nic neposílá", async () => assert.deepEqual(await run([], {}), { ok: false, sent: [], logged: "" }));

test("opakuje jen zprávu, která určitě neodešla, a se stejným klíčem", async () => {
  const again = await run([502, 202]);
  assert.equal(again.ok, true);
  assert.equal(again.sent.length, 2);
  assert.equal(again.sent[0].idempotency_key, again.sent[1].idempotency_key);
  assert.equal((await run([new Error("jana@example.com")])).sent.length, 1);
  assert.equal((await run([429])).sent.length, 1);
});

test("adresa, odkaz ani token nejdou do logu", async () => {
  const { logged } = await run([new Error("jana@example.com tajne")]);
  assert.match(logged, /login_link/);
  assert.doesNotMatch(logged, /jana@|tajn/);
});
