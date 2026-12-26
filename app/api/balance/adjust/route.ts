import { allocationOf } from "@/lib/settings";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { balanceAdjustments, expenses, incomes, settings } from "@/db/schema";
import { withTransaction } from "@/lib/db";
import { calcBalanceDelta, calcTotalMoney } from "@/lib/finance";
import { getTodayInTimezone } from "@/lib/format";
import { requireApiSession } from "@/lib/session";

const adjustmentSchema = z.strictObject({ actual_total: z.int().nonnegative() });

export async function POST(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const parsed = adjustmentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, error: "Jumlah uang tidak valid" }, { status: 400 });
  }

  const userId = session.user.id;
  const actualTotal = parsed.data.actual_total;
  try {
    const adjustment = await withTransaction(async (tx) => {
      // Lock before reading totals so a waiting request sees the preceding commit.
      const [profile] = await tx.select({
        timezone: settings.timezone,
        pctNeeds: settings.pctNeeds, pctFun: settings.pctFun, pctSaving: settings.pctSaving,
        openingBalance: settings.openingBalance,
      }).from(settings).where(eq(settings.userId, userId)).for("update");
      if (!profile) throw new Error("Missing settings");

      const [totals] = await tx.select({
        totalIncomes: sql`(select coalesce(sum(${incomes.amount}), 0) from ${incomes}
          where ${incomes.userId} = ${userId})`.mapWith(Number),
        totalExpenses: sql`(select coalesce(sum(${expenses.amount}), 0) from ${expenses}
          where ${expenses.userId} = ${userId})`.mapWith(Number),
        totalAdjustments: sql`coalesce(sum(${balanceAdjustments.delta}), 0)`.mapWith(Number),
      }).from(balanceAdjustments).where(eq(balanceAdjustments.userId, userId));

      const { openingBalance, timezone } = profile;
      const appTotal = calcTotalMoney({ openingBalance, ...totals });
      const delta = calcBalanceDelta(appTotal, actualTotal);
      if (![openingBalance, ...Object.values(totals), appTotal, delta].every(Number.isSafeInteger)) {
        throw new RangeError("Unsafe balance");
      }
      const adjustedOn = getTodayInTimezone(timezone);
      if (delta === 0) {
        const [last] = await tx.select().from(balanceAdjustments)
          .where(eq(balanceAdjustments.userId, userId))
          .orderBy(desc(balanceAdjustments.id)).limit(1);
        if (last?.actualTotal === actualTotal && last.adjustedOn === adjustedOn) {
          return last;
        }
      }

      const [saved] = await tx.insert(balanceAdjustments)
        .values({ userId, adjustedOn, appTotal, actualTotal, delta, allocation: allocationOf(profile) }).returning();
      return saved;
    });
    return Response.json({ adjustment });
  } catch {
    return Response.json({ ok: false, error: "Gagal menyesuaikan saldo" }, { status: 500 });
  }
}
