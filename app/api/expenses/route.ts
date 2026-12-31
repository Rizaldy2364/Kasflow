import { and, desc, eq, gte, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { categories, expenses } from "@/db/schema";
import { db, withTransaction } from "@/lib/db";
import { guardSavings } from "@/lib/savings-guard";
import {
  createExpenseSchema,
  dateRangeQuerySchema,
} from "@/lib/transaction-validation";
import { requireApiSession } from "@/lib/session";

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const url = new URL(request.url);
  const query = dateRangeQuerySchema.safeParse(
    Object.fromEntries(url.searchParams),
  );
  if (!query.success) {
    return NextResponse.json(
      { ok: false, error: "Filter pengeluaran tidak valid" },
      { status: 400 },
    );
  }

  const filters = [eq(expenses.userId, session.user.id)];
  if (query.data.from) filters.push(gte(expenses.spentOn, query.data.from));
  if (query.data.to) filters.push(lte(expenses.spentOn, query.data.to));

  try {
    const rows = await db
      .select()
      .from(expenses)
      .where(and(...filters))
      .orderBy(desc(expenses.spentOn), desc(expenses.createdAt));

    return NextResponse.json({ expenses: rows });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal memuat pengeluaran" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid" },
      { status: 400 },
    );
  }

  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Data pengeluaran tidak valid" },
      { status: 400 },
    );
  }

  try {
    const [category] = await db
      .select({ defaultType: categories.defaultType })
      .from(categories)
      .where(
        and(
          eq(categories.id, parsed.data.categoryId),
          eq(categories.userId, session.user.id),
          eq(categories.isArchived, false),
        ),
      );

    if (!category) {
      return NextResponse.json(
        { ok: false, error: "Kategori tidak valid" },
        { status: 400 },
      );
    }

    const userId = session.user.id;
    const type = parsed.data.type ?? category.defaultType;
    const values = { ...parsed.data, userId, type };
    if (type !== "savings") {
      const [expense] = await db.insert(expenses).values(values).returning();
      return NextResponse.json({ expense }, { status: 201 });
    }
    return await withTransaction(async tx => {
      const warning = await guardSavings(tx, userId, request, { from: type, date: values.spentOn, amount: values.amount });
      if (warning) return warning;
      const [expense] = await tx.insert(expenses).values(values).returning();
      return NextResponse.json({ expense }, { status: 201 });
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan pengeluaran" },
      { status: 500 },
    );
  }
}
