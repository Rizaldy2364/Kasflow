import { and, between, desc, eq, sql } from "drizzle-orm";
import { balanceAdjustments, categories, expenses, incomes } from "@/db/schema";
import { db } from "@/lib/db";
import { ownedCategory } from "@/lib/summary";

export const recentLimit = 10;

export function transactionQueries(userId: string, start: string, end: string, history: boolean) {
  const incomeQuery = db.select({
    id: incomes.id, date: incomes.receivedOn, createdAt: incomes.createdAt,
    source: incomes.source, note: incomes.note,
    amount: sql`cast(${incomes.amount} as text)`.mapWith(BigInt),
  }).from(incomes)
    .where(and(eq(incomes.userId, userId), between(incomes.receivedOn, start, end)))
    .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt), desc(incomes.id));
  return [
    db.select({
      id: expenses.id, spentOn: expenses.spentOn, createdAt: expenses.createdAt,
      categoryId: expenses.categoryId, name: categories.name, icon: categories.icon, defaultType: categories.defaultType, type: expenses.type,
      note: expenses.note, amount: sql`cast(${expenses.amount} as text)`.mapWith(BigInt),
    }).from(expenses).leftJoin(categories, ownedCategory(userId))
      .where(and(eq(expenses.userId, userId), between(expenses.spentOn, start, end)))
      .orderBy(desc(expenses.spentOn), desc(expenses.createdAt), desc(expenses.id)),
    history ? incomeQuery : incomeQuery.limit(recentLimit),
    db.select({
      id: balanceAdjustments.id, date: balanceAdjustments.adjustedOn, createdAt: balanceAdjustments.createdAt,
      appTotal: sql`cast(${balanceAdjustments.appTotal} as text)`.mapWith(BigInt),
      actualTotal: sql`cast(${balanceAdjustments.actualTotal} as text)`.mapWith(BigInt),
      delta: sql`cast(${balanceAdjustments.delta} as text)`.mapWith(BigInt),
    }).from(balanceAdjustments)
      .where(and(eq(balanceAdjustments.userId, userId), between(balanceAdjustments.adjustedOn, start, end)))
      .orderBy(desc(balanceAdjustments.adjustedOn), desc(balanceAdjustments.createdAt), desc(balanceAdjustments.id)),
  ] as const;
}

type Rows = ReturnType<typeof transactionQueries>;

export function mergeTransactions(
  spending: Awaited<Rows[0]>, incomeRows: Awaited<Rows[1]>, adjustments: Awaited<Rows[2]>, history: boolean,
  transfers: { id: number; date: string; createdAt: Date; amount: number; from: string; to: string; note: string | null }[] = [],
) {
  return [
    ...(history ? spending : spending.slice(0, recentLimit)).map(({ spentOn, id, createdAt, categoryId, name, icon, type, note, amount }) => ({
      id, createdAt, categoryId, name, icon, type, note, amount, date: spentOn, kind: "expense",
    })),
    ...(history ? adjustments : adjustments.slice(0, recentLimit)).map(row => ({ ...row, kind: "adjustment", amount: row.delta })),
    ...transfers.map(row => ({ ...row, kind: "transfer" })),
    ...incomeRows.map((row) => ({ ...row, kind: "income" })),
  ].sort((a, b) => b.date.localeCompare(a.date) ||
    b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);
}
