import type { ExpenseType } from "@/lib/finance";
import { and, eq, sql } from "drizzle-orm";
import { categories, expenses, settings, user } from "@/db/schema";
import { db } from "@/lib/db";

export const fundProfile = {
  pctNeeds: settings.pctNeeds, pctFun: settings.pctFun, pctSaving: settings.pctSaving,
  openingAllocation: settings.openingAllocation,
  accountMonth: sql<string>`to_char(${user.createdAt} at time zone ${settings.timezone}, 'YYYY-MM')`,
  timezone: settings.timezone,
  carryOver: settings.carryOver,
  openingBalance: sql`cast(${settings.openingBalance} as text)`.mapWith(BigInt),
};

export function summarySettings(userId: string) {
  return db.select(fundProfile).from(settings).innerJoin(user, eq(user.id, settings.userId)).where(eq(settings.userId, userId));
}

export function ownedCategory(userId: string) {
  return and(eq(categories.id, expenses.categoryId), eq(categories.userId, userId));
}

export type CategoryStyle = { icon: string | null; defaultType: ExpenseType | null };

export function categoryStyles(rows: (CategoryStyle & { categoryId: number })[]) {
  const styles: Record<number, CategoryStyle> = {};
  for (const { categoryId, icon, defaultType } of rows) styles[categoryId] ??= { icon, defaultType };
  return styles;
}

export { byCategory } from "./by-category";

export function summaryResponse(data: object) {
  return new Response(JSON.stringify(data, (_, value) => {
    if (typeof value !== "bigint") return value;
    return Number.isSafeInteger(Number(value)) ? Number(value) : value.toString();
  }), { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
}
