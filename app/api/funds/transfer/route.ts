import { and, desc, eq, gte, lte } from "drizzle-orm";
import { fundTransfers as table } from "@/db/schema";
import { db } from "@/lib/db";
import { limitOperation } from "@/lib/deletion";
import { requireApiSession } from "@/lib/session";
import { summaryResponse } from "@/lib/summary";
import { dateRangeQuerySchema } from "@/lib/transaction-validation";
import { changeTransfer } from "./change";

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const denied = await limitOperation(session.user.id, "transfer-list");
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const parsed = dateRangeQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== Object.keys(parsed.data).length)
    return Response.json({ error: "Rentang tidak valid." }, { status: 400 });
  const { from, to } = parsed.data;
  try {
    const transfers = await db.select({ id: table.id, from: table.from, to: table.to, amount: table.amount,
      date: table.date, note: table.note, createdAt: table.createdAt }).from(table)
      .where(and(eq(table.userId, session.user.id), from ? gte(table.date, from) : undefined, to ? lte(table.date, to) : undefined))
      .orderBy(desc(table.date), desc(table.id));
    return summaryResponse({ transfers });
  } catch {
    return Response.json({ error: "Daftar pindah dana gagal dimuat." }, { status: 500 });
  }
}

export function POST(request: Request) {
  return changeTransfer(request);
}
