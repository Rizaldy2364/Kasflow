import { or, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { deletionLimits as limits } from "@/db/schema";
import { db } from "./db";

const empty = z.strictObject({});
export function noQuery(request: Request) {
  return empty.safeParse(Object.fromEntries(new URL(request.url).searchParams)).success;
}

// A single conditional upsert serializes concurrent attempts across server instances.
export async function limitOperation(userId: string, scope: "item" | "data" | "account" | "download" | "restore" | "transfer" | "transfer-list" | "goals") {
  const expired = sql`${limits.startedAt} <= now() - interval '1 minute'`;
  try {
    const rows = await db.insert(limits).values({ userId, scope }).onConflictDoUpdate({
      target: [limits.userId, limits.scope],
      set: {
        startedAt: sql`case when ${expired} then now() else ${limits.startedAt} end`,
        attempts: sql`case when ${expired} then 1 else ${limits.attempts} + 1 end`,
      },
      setWhere: or(expired, lt(limits.attempts, scope === "item" || scope === "goals" || scope.startsWith("transfer") ? 20 : 5)),
    }).returning({ attempts: limits.attempts });
    if (!rows.length) return Response.json({ error: "Terlalu banyak percobaan. Tunggu satu menit." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
    return null;
  } catch {
    return Response.json({ error: "Permintaan belum dapat diproses." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function guardDeletion(request: Request, userId: string, scope: "item" | "data" | "account" = "item") {
  const denied = await limitOperation(userId, scope);
  if (denied) return denied;
  try {
    const invalid = () => Response.json({ error: "Permintaan hapus tidak valid." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    if (!noQuery(request)) return invalid();
    // Next can supply an empty stream for a DELETE with no payload.
    if (scope !== "account" && request.body) {
      const reader = request.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value.length) {
          await reader.cancel();
          return invalid();
        }
      }
    }
    return null;
  } catch {
    return Response.json({ error: "Permintaan belum dapat diproses." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
