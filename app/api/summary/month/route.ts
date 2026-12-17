import { eq, sql } from "drizzle-orm";
import { mergeTransactions, transactionQueries } from "@/lib/transaction-queries";
import { z } from "zod";
import { balanceAdjustments, expenses, incomes } from "@/db/schema";
import { db } from "@/lib/db";
import {
  calcMonthBalance, calcMonthOpeningBalance, calcTotalMoney,
  calcTypeRatio, findMostExpensiveWeekday,
} from "@/lib/finance";
import { requireApiSession } from "@/lib/session";
import { byCategory, summaryResponse, summarySettings } from "@/lib/summary";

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
    const [[profile], [income], [expense], [adjustment], spending, incomeRows, adjustments] = await db.batch([
      summarySettings(userId),
      db.select(totals(incomes.amount, incomes.receivedOn)).from(incomes)
        .where(eq(incomes.userId, userId)),
      db.select(totals(expenses.amount, expenses.spentOn)).from(expenses)
        .where(eq(expenses.userId, userId)),
      db.select(totals(balanceAdjustments.delta, balanceAdjustments.adjustedOn)).from(balanceAdjustments)
        .where(eq(balanceAdjustments.userId, userId)),
      ...transactionQueries(userId, start, end, !!history),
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

    const transactions = mergeTransactions(spending, incomeRows, adjustments, !!history);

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
