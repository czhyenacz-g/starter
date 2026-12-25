import { createHash, randomBytes } from "node:crypto";

// 256 náhodných bitů z CSPRNG. Do databáze ukládejte jen otisk, únik databáze pak nikoho nepřihlásí.
export const newSecret = () => randomBytes(32).toString("base64url");
export const isSecret = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const hashSecret = (value: string) => createHash("sha256").update(value).digest("hex");
