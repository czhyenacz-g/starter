import assert from "node:assert/strict";
import { test } from "node:test";
import { clearCookie, readCookie, SESSION_COOKIE, sessionCookie } from "../features/passwordless-auth/cookies.ts";
import { isSameOrigin, SESSION_HEADER } from "../features/passwordless-auth/origin.ts";
import { hashSecret, isSecret, newSecret } from "../features/passwordless-auth/tokens.ts";

test("token: 256 bitů, pokaždé jiný, otisk ho neprozradí", () => {
  const [a, b] = [newSecret(), newSecret()];
  assert.ok(isSecret(a) && a !== b && Buffer.from(a, "base64url").length === 32);
  assert.match(hashSecret(a), /^[0-9a-f]{64}$/);
  for (const bad of [null, "", "x", `${a}x`, a.slice(1), `${a.slice(1)}/`]) assert.equal(isSecret(bad), false);
});

test("cookie relace: jen HTTPS, nedostupná skriptu, bez Domain", () => {
  const cookie = sessionCookie("abc", 60);
  for (const part of ["__Host-", "HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) assert.ok(cookie.includes(part), part);
  assert.ok(!/Domain/i.test(cookie) && clearCookie().includes("Max-Age=0"));
  assert.equal(readCookie(new Request("https://example.com", { headers: { cookie: `x${SESSION_COOKIE}=zly; ${SESSION_COOKIE}=a=b` } }), SESSION_COOKIE), "a=b");
});

test("původ: cizí web, chybějící hlavička ani podvržený Host neprojdou", () => {
  const from = (headers: Record<string, string>) => isSameOrigin(new Request("https://utocnik.example/api", { headers }), "https://example.com");
  assert.equal(from({ [SESSION_HEADER]: "1", origin: "https://example.com" }), true);
  assert.equal(from({ [SESSION_HEADER]: "1", "sec-fetch-site": "same-origin" }), true);
  assert.equal(from({ origin: "https://example.com" }), false);
  assert.equal(from({ [SESSION_HEADER]: "1", origin: "https://utocnik.example" }), false);
  assert.equal(from({ [SESSION_HEADER]: "1", "sec-fetch-site": "same-site", origin: "https://example.com" }), false);
});
