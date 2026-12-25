// Prefix __Host- vynutí v prohlížeči Secure, Path=/ a žádnou Domain. Subdoména tak cookie nepodvrhne.
export const SESSION_COOKIE = "__Host-session";

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}
export const sessionCookie = (token: string, maxAge: number, name = SESSION_COOKIE) => `${name}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
export const clearCookie = (name = SESSION_COOKIE) => sessionCookie("", 0, name);
