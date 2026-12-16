import { parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

function endpoint(value) {
  const url = URL.parse(value);
  if (!url || !["postgres:", "postgresql:"].includes(url.protocol)) return null;
  return url.hostname.toLowerCase().split(".")[0].replace(/-pooler$/, "");
}

export function testDatabase(env, local) {
  const target = (env.DATABASE_URL_TEST ?? local.DATABASE_URL_TEST)?.trim();
  if (!target) throw new Error("DATABASE_URL_TEST wajib diisi.");
  const id = endpoint(target);
  const originals = [env.DATABASE_URL, local.DATABASE_URL].filter(Boolean);
  if (!originals.length || originals.some((url) => !endpoint(url) || endpoint(url) === id)) {
    throw new Error("Endpoint uji harus berbeda dari DATABASE_URL.");
  }
  const url = URL.parse(target);
  if (!id?.startsWith("ep-") || !url.hostname.endsWith(".neon.tech") ||
      [...url.searchParams.keys()].some((key) => !["sslmode", "channel_binding"].includes(key))) {
    throw new Error("Gunakan URL PostgreSQL Neon khusus uji tanpa pengalihan koneksi.");
  }
  return target;
}

export function configureTestDatabase() {
  const local = existsSync(".env.local") ? parse(readFileSync(".env.local")) : {};
  const target = testDatabase(process.env, local);
  // Only the isolated Vitest worker receives these values, before any app import.
  process.env.DATABASE_URL = target;
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
  process.env.RESEND_API_KEY = "disabled-in-integration";
}
