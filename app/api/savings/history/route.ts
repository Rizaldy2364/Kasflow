import { and, desc, eq, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { savingsActivity as activity, savingsGoals, settings } from "@/db/schema";
import { db } from "@/lib/db";
import { requireApiSession } from "@/lib/session";
import { summaryResponse } from "@/lib/summary";
import { entityIdSchema } from "@/lib/transaction-validation";

const query = z.strictObject({ goal: entityIdSchema.optional(), before: entityIdSchema.optional() });
const pageSize = 5;

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== Object.keys(parsed.data).length)
    return Response.json({ error: "Parameter riwayat tidak valid." }, { status: 400 });
  const { goal, before } = parsed.data;
  try {
    const rows = await db.select({
      name: savingsGoals.name, deleted: sql<boolean>`${savingsGoals.deletedAt} is not null`,
      id: activity.id, goalId: activity.goalId, amount: activity.amount, balance: activity.balance, kind: activity.kind,
      date: sql<string>`to_char(${activity.createdAt} at time zone ${settings.timezone}, 'YYYY-MM-DD')`,
      time: sql<string>`to_char(${activity.createdAt} at time zone ${settings.timezone}, 'HH24:MI')`,
    }).from(activity).innerJoin(settings, eq(settings.userId, activity.userId))
      .innerJoin(savingsGoals, and(eq(activity.goalId, savingsGoals.id), eq(activity.userId, savingsGoals.userId)))
      .where(and(eq(activity.userId, session.user.id), goal ? eq(activity.goalId, goal) : undefined,
        before ? lt(activity.id, before) : undefined))
      .orderBy(desc(activity.id)).limit(pageSize + 1);
    return summaryResponse({ rows: rows.slice(0, pageSize), more: rows.length > pageSize });
  } catch {
    return Response.json({ error: "Riwayat target gagal dimuat." }, { status: 500 });
  }
}
