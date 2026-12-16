import { and, eq, sql } from "drizzle-orm";
import { categories, expenses, settings } from "@/db/schema";
import { db } from "@/lib/db";

export function summarySettings(userId: string) {
  return db.select({
    timezone: settings.timezone,
    carryOver: settings.carryOver,
    openingBalance: sql`cast(${settings.openingBalance} as text)`.mapWith(BigInt),
  }).from(settings).where(eq(settings.userId, userId));
}

export function ownedCategory(userId: string) {
  return and(eq(categories.id, expenses.categoryId), eq(categories.userId, userId));
}

type Spending = { categoryId: number; name: string | null; amount: bigint };

export function byCategory(rows: Spending[]) {
  const groups = new Map<number, Spending>();
  for (const { categoryId, name, amount } of rows) {
    const group = groups.get(categoryId);
    if (group) group.amount += amount;
    else groups.set(categoryId, { categoryId, name, amount });
  }
  return [...groups.values()].sort((a, b) =>
    a.amount === b.amount ? a.categoryId - b.categoryId : a.amount > b.amount ? -1 : 1,
  );
}

export function summaryResponse(data: object) {
  return new Response(JSON.stringify(data, (_, value) => {
    if (typeof value !== "bigint") return value;
    return Number.isSafeInteger(Number(value)) ? Number(value) : value.toString();
  }), { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
}
