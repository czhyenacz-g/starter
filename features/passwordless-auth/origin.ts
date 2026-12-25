/** Vlastní hlavička. Cizí web ji bez předběžného dotazu CORS poslat nemůže, proto ji v CORS nikdy nepovolujte. */
export const SESSION_HEADER = "x-app-session";

/** Přijde požadavek ze stránek webu? `siteUrl` berte z konfigurace projektu, nikdy z hlavičky Host. */
export function isSameOrigin(request: Request, siteUrl: string): boolean {
  if (request.headers.get(SESSION_HEADER) !== "1") return false;
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  return site ? site === "same-origin" : !origin || origin === new URL(siteUrl).origin;
}
