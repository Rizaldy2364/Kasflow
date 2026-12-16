import { and, between, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { categories, expenses } from "@/db/schema";
import { db } from "@/lib/db";
import { getTodayInTimezone } from "@/lib/format";
import { requireApiSession } from "@/lib/session";
import { byCategory, ownedCategory, summaryResponse, summarySettings } from "@/lib/summary";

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
    const [[profile], rows] = await db.batch([
      summarySettings(userId),
      db.select({
        spentOn: expenses.spentOn,
        categoryId: expenses.categoryId,
        name: categories.name,
        amount: sql`cast(sum(${expenses.amount}) as text)`.mapWith(BigInt),
      }).from(expenses).leftJoin(categories, ownedCategory(userId))
        .where(and(eq(expenses.userId, userId),
          between(expenses.spentOn, y + "-01-01", y + "-12-31")))
        .groupBy(expenses.spentOn, expenses.categoryId, categories.name),
    ]);
    const current = getTodayInTimezone(profile.timezone).slice(0, 7);
    const months = Array.from({ length: 12 }, (_, i) => ({
      ym: y + "-" + String(i + 1).padStart(2, "0"), amount: BigInt(0),
    }));
    for (const row of rows) {
      months[Number(row.spentOn.slice(5, 7)) - 1].amount += row.amount;
    }
    const totalExpenses = months.reduce((sum, month) => sum + month.amount, BigInt(0));
    const eligible = months.filter((month) => month.ym <= current);
    let cheapestMonth = null;
    let mostExpensiveMonth = null;
    if (eligible.some((month) => month.amount > 0)) {
      cheapestMonth = eligible.reduce((a, b) => b.amount < a.amount ? b : a);
      mostExpensiveMonth = eligible.reduce((a, b) => b.amount > a.amount ? b : a);
    }
    return summaryResponse({
      y, totalExpenses, months, largestCategory: byCategory(rows)[0] ?? null,
      cheapestMonth, mostExpensiveMonth,
    });
  } catch {
    return Response.json({ error: "Gagal memuat ringkasan tahun" }, { status: 500 });
  }
}
