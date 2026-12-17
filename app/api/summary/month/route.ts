import { and, between, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { balanceAdjustments, categories, expenses, incomes } from "@/db/schema";
import { db } from "@/lib/db";
import {
  calcMonthBalance, calcMonthOpeningBalance, calcTotalMoney,
  calcTypeRatio, findMostExpensiveWeekday,
} from "@/lib/finance";
import { requireApiSession } from "@/lib/session";
import { byCategory, ownedCategory, summaryResponse, summarySettings } from "@/lib/summary";

const query = z.strictObject({ ym: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/), history: z.literal("1").optional() });

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== Object.keys(parsed.data).length) {
    return Response.json({ error: "Bulan tidak valid" }, { status: 400 });
  }

  const { ym, history } = parsed.data;
  const userId = session.user.id;
  // All three date columns already contain local calendar dates, not UTC instants.
  const start = ym + "-01";
  const endDate = new Date(start + "T00:00:00Z");
  endDate.setUTCMonth(endDate.getUTCMonth() + 1, 0);
  const end = endDate.toISOString().slice(0, 10);

  function totals(amount: typeof incomes.amount | typeof expenses.amount | typeof balanceAdjustments.delta,
    date: typeof incomes.receivedOn | typeof expenses.spentOn | typeof balanceAdjustments.adjustedOn) {
    return {
      all: sql`cast(coalesce(sum(${amount}), 0) as text)`.mapWith(BigInt),
      before: sql`cast(coalesce(sum(${amount}) filter (where ${date} < ${start}), 0) as text)`.mapWith(BigInt),
      month: sql`cast(coalesce(sum(${amount}) filter (where ${date} between ${start} and ${end}), 0) as text)`.mapWith(BigInt),
    };
  }

  try {
    const incomeQuery = db.select({
      id: incomes.id, date: incomes.receivedOn, createdAt: incomes.createdAt,
      source: incomes.source, note: incomes.note,
      amount: sql`cast(${incomes.amount} as text)`.mapWith(BigInt),
    }).from(incomes)
      .where(and(eq(incomes.userId, userId), between(incomes.receivedOn, start, end)))
      .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt), desc(incomes.id));
    const [[profile], [income], [expense], [adjustment], spending, incomeRows, adjustments] = await db.batch([
      summarySettings(userId),
      db.select(totals(incomes.amount, incomes.receivedOn)).from(incomes)
        .where(eq(incomes.userId, userId)),
      db.select(totals(expenses.amount, expenses.spentOn)).from(expenses)
        .where(eq(expenses.userId, userId)),
      db.select(totals(balanceAdjustments.delta, balanceAdjustments.adjustedOn)).from(balanceAdjustments)
        .where(eq(balanceAdjustments.userId, userId)),
      db.select({
        id: expenses.id, spentOn: expenses.spentOn, createdAt: expenses.createdAt,
        categoryId: expenses.categoryId, name: categories.name, type: expenses.type,
        note: expenses.note, amount: sql`cast(${expenses.amount} as text)`.mapWith(BigInt),
      }).from(expenses).leftJoin(categories, ownedCategory(userId))
        .where(and(eq(expenses.userId, userId), between(expenses.spentOn, start, end)))
        .orderBy(desc(expenses.spentOn), desc(expenses.createdAt), desc(expenses.id)),
      history ? incomeQuery : incomeQuery.limit(5),
      db.select({
        id: balanceAdjustments.id, date: balanceAdjustments.adjustedOn, createdAt: balanceAdjustments.createdAt,
        appTotal: sql`cast(${balanceAdjustments.appTotal} as text)`.mapWith(BigInt),
        actualTotal: sql`cast(${balanceAdjustments.actualTotal} as text)`.mapWith(BigInt),
        delta: sql`cast(${balanceAdjustments.delta} as text)`.mapWith(BigInt),
      }).from(balanceAdjustments)
        .where(and(eq(balanceAdjustments.userId, userId), between(balanceAdjustments.adjustedOn, start, end)))
        .orderBy(desc(balanceAdjustments.adjustedOn), desc(balanceAdjustments.createdAt), desc(balanceAdjustments.id)),
    ]);

    const total = (period: "all" | "before") => calcTotalMoney({
      openingBalance: profile.openingBalance,
      totalIncomes: income[period],
      totalExpenses: expense[period],
      totalAdjustments: adjustment[period],
    });
    const monthOpeningBalance = calcMonthOpeningBalance({
      carryOver: profile.carryOver, previousEndTotal: total("before"),
    });
    const monthBalance = calcMonthBalance({
      openingBalance: monthOpeningBalance,
      monthIncomes: income.month, monthExpenses: expense.month, monthAdjustments: adjustment.month,
    });
    const days = Array.from({ length: endDate.getUTCDate() }, (_, i) => ({
      date: ym + "-" + String(i + 1).padStart(2, "0"), amount: BigInt(0),
    }));
    for (const row of spending) days[Number(row.spentOn.slice(-2)) - 1].amount += row.amount;

    const transactions = [
      ...(history ? spending : spending.slice(0, 5)).map(({ spentOn, ...row }) => ({ ...row, date: spentOn, kind: "expense" })),
      ...(history ? adjustments : adjustments.slice(0, 5)).map(row => ({ ...row, kind: "adjustment", amount: row.delta })),
      ...incomeRows.map((row) => ({ ...row, kind: "income" })),
    ].sort((a, b) => b.date.localeCompare(a.date) ||
      b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);

    return summaryResponse({
      monthOpeningBalance, totalAdjustments: adjustment.month, adjustments,
      ym, totalMoney: total("all"), monthBalance, totalIncomes: income.month,
      totalExpenses: expense.month, byCategory: byCategory(spending), byDay: days,
      byType: calcTypeRatio(spending), mostExpensiveWeekday: findMostExpensiveWeekday(spending),
      recentTransactions: transactions.slice(0, 5),
      transactions: history ? transactions : undefined,
    });
  } catch {
    return Response.json({ error: "Gagal memuat ringkasan bulan" }, { status: 500 });
  }
}
