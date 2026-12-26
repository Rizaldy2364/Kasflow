import { and, between, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { balanceAdjustments, categories, expenses, incomes } from "@/db/schema";
import { db } from "@/lib/db";
import { getTodayInTimezone } from "@/lib/format";
import { requireApiSession } from "@/lib/session";
import { byCategory, categoryStyles, ownedCategory, summaryResponse, summarySettings } from "@/lib/summary";

const query = z.strictObject({ y: z.string().regex(/^(?!0000)\d{4}$/) });

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== 1) {
    return Response.json({ error: "Tahun tidak valid" }, { status: 400 });
  }

  const { y } = parsed.data;
  const userId = session.user.id;
  try {
    const start = y + "-01-01";
    const end = y + "-12-31";
    const [[profile], rows, [expense], [income], [adjustment]] = await db.batch([
      summarySettings(userId),
      db.select({
        spentOn: expenses.spentOn,
        categoryId: expenses.categoryId,
        name: categories.name, icon: categories.icon, defaultType: categories.defaultType,
        amount: sql`cast(sum(${expenses.amount}) as text)`.mapWith(BigInt),
      }).from(expenses).leftJoin(categories, ownedCategory(userId))
        .where(and(eq(expenses.userId, userId),
          between(expenses.spentOn, start, end)))
        .groupBy(expenses.spentOn, expenses.categoryId, categories.name, categories.icon, categories.defaultType),
      db.select({
        first: sql<string | null>`min(${expenses.spentOn})`,
      }).from(expenses).where(eq(expenses.userId, userId)),
      db.select({
        first: sql<string | null>`min(${incomes.receivedOn})`,
        count: sql`count(*) filter (where ${incomes.receivedOn} between ${start} and ${end})`.mapWith(Number),
      }).from(incomes).where(eq(incomes.userId, userId)),
      db.select({
        first: sql<string | null>`min(${balanceAdjustments.adjustedOn})`,
        total: sql`cast(sum(${balanceAdjustments.delta}) filter
          (where ${balanceAdjustments.adjustedOn} between ${start} and ${end}) as text)`.mapWith(BigInt),
      }).from(balanceAdjustments).where(eq(balanceAdjustments.userId, userId)),
    ]);
    const current = getTodayInTimezone(profile.timezone).slice(0, 7);
    const months = Array.from({ length: 12 }, (_, i) => ({
      ym: y + "-" + String(i + 1).padStart(2, "0"), amount: BigInt(0),
    }));
    for (const row of rows) {
      months[Number(row.spentOn.slice(5, 7)) - 1].amount += row.amount;
    }
    const totalExpenses = months.reduce((sum, month) => sum + month.amount, BigInt(0));
    const firstMonth = [expense.first, income.first, adjustment.first]
      .filter((date): date is string => !!date).sort()[0]?.slice(0, 7);
    const eligible = months.filter(month => firstMonth && month.ym >= firstMonth && month.ym <= current);
    let cheapestMonth = null;
    let mostExpensiveMonth = null;
    if (eligible.length >= 2 && eligible.some(month => month.amount > 0)) {
      cheapestMonth = eligible.reduce((a, b) => b.amount < a.amount ? b : a);
      mostExpensiveMonth = eligible.reduce((a, b) => b.amount > a.amount ? b : a);
    }
    const topCategories = byCategory(rows).slice(0, 3);
    return summaryResponse({
      categoryStyles: categoryStyles(rows),
      y, totalExpenses, months, largestCategory: topCategories[0] ?? null, topCategories,
      eligibleMonths: eligible.length, currentMonth: current,
      hasTransactions: rows.length > 0 || income.count > 0 || adjustment.total !== null,
      totalAdjustments: adjustment.total,
      cheapestMonth, mostExpensiveMonth,
    });
  } catch {
    return Response.json({ error: "Gagal memuat ringkasan tahun" }, { status: 500 });
  }
}
