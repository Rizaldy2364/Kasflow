import { fundProfile } from "./summary";
import { and, eq, lte, ne, sql } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";
import { balanceAdjustments, expenses, fundTransfers, incomes, settings, user } from "@/db/schema";
import { getTodayInTimezone } from "./format";
import type { FundInput } from "./funds";

// Lock the same account before reading balances and writing a transfer.
export async function fundLedger(tx: NeonDatabase, userId: string, options: {
  date?: string; exclude?: number; preview?: boolean; lock?: boolean;
} = {}) {
  const { date, exclude, lock, preview } = options;
  const query = tx.select(fundProfile).from(settings).innerJoin(user, eq(user.id, settings.userId)).where(eq(settings.userId, userId));
  const [profile] = await (lock ? query.for("update", { of: settings }) : query);
  const today = getTodayInTimezone(profile.timezone);
  const end = date ?? today;
  const proposal = preview || lock;
  const [deposits, corrections, spending, transfers] = await Promise.all([
    tx.select({ date: incomes.receivedOn, allocation: incomes.allocation,
      amount: sql`${incomes.amount}::text`.mapWith(BigInt) }).from(incomes).where(and(eq(incomes.userId, userId), proposal ? lte(incomes.receivedOn, end) : undefined)),
    tx.select({ date: balanceAdjustments.adjustedOn, allocation: balanceAdjustments.allocation,
      amount: sql`${balanceAdjustments.delta}::text`.mapWith(BigInt) })
      .from(balanceAdjustments).where(and(eq(balanceAdjustments.userId, userId), proposal ? lte(balanceAdjustments.adjustedOn, end) : undefined)),
    tx.select({ date: expenses.spentOn, type: expenses.type,
      amount: sql`sum(${expenses.amount})::text`.mapWith(BigInt) }).from(expenses)
      .where(and(eq(expenses.userId, userId), proposal ? lte(expenses.spentOn, end) : undefined)).groupBy(expenses.spentOn, expenses.type),
    tx.select({ date: fundTransfers.date, from: fundTransfers.from, to: fundTransfers.to,
      amount: sql`${fundTransfers.amount}::text`.mapWith(BigInt) }).from(fundTransfers)
      .where(and(eq(fundTransfers.userId, userId), proposal ? lte(fundTransfers.date, end) : undefined,
        exclude ? ne(fundTransfers.id, exclude) : undefined)),
  ]);
  const inflows = [...deposits, ...corrections];
  // A proposed transfer can itself be the first transaction.
  const first = [...inflows, ...spending, ...transfers].reduce((min, row) =>
    !min || row.date < min ? row.date : min, proposal ? end : "");
  const input: FundInput = { profile, end, firstMonth: first.slice(0, 7) || profile.accountMonth,
    inflows, expenses: spending, transfers };
  return { today, input };
}
