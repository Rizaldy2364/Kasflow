import { count, eq } from "drizzle-orm";
import { balanceAdjustments, expenses, fundTransfers, incomes } from "@/db/schema";
import { db } from "@/lib/db";
import { guardDeletion, noQuery } from "@/lib/deletion";
import { requireApiSession } from "@/lib/session";

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  if (!noQuery(request)) return Response.json({ error: "Parameter tidak valid." }, { status: 400 });
  const id = session.user.id;
  const [[expense], [income], [adjustment], [transfer]] = await db.batch([
    db.select({ n: count() }).from(expenses).where(eq(expenses.userId, id)),
    db.select({ n: count() }).from(incomes).where(eq(incomes.userId, id)),
    db.select({ n: count() }).from(balanceAdjustments).where(eq(balanceAdjustments.userId, id)),
    db.select({ n: count() }).from(fundTransfers).where(eq(fundTransfers.userId, id)),
  ]);
  return Response.json({ expenses: expense.n, incomes: income.n, adjustments: adjustment.n, transfers: transfer.n },
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const id = session.user.id;
  const denied = await guardDeletion(request, id, "data");
  if (denied) return denied;
  try {
    // Neon HTTP executes a batch in a single transaction.
    await db.batch([
      db.delete(fundTransfers).where(eq(fundTransfers.userId, id)),
      db.delete(expenses).where(eq(expenses.userId, id)),
      db.delete(incomes).where(eq(incomes.userId, id)),
      db.delete(balanceAdjustments).where(eq(balanceAdjustments.userId, id)),
    ]);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Data gagal dihapus." }, { status: 500 });
  }
}
