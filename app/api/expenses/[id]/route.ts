import { guardDeletion } from "@/lib/deletion";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { categories, expenses } from "@/db/schema";
import { db, withTransaction } from "@/lib/db";
import { guardSavings } from "@/lib/savings-guard";
import {
  entityIdSchema,
  updateExpenseSchema,
} from "@/lib/transaction-validation";
import { requireApiSession } from "@/lib/session";

type ExpenseContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: ExpenseContext) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const parsedId = entityIdSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false, error: "ID pengeluaran tidak valid" },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON tidak valid" },
      { status: 400 },
    );
  }

  const parsed = updateExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Data pengeluaran tidak valid" },
      { status: 400 },
    );
  }

  try {
    const values = { ...parsed.data };
    if (parsed.data.categoryId !== undefined) {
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
      values.type = parsed.data.type ?? category.defaultType;
    }

    const userId = session.user.id;
    const owner = and(eq(expenses.id, parsedId.data), eq(expenses.userId, userId));
    return await withTransaction(async tx => {
      const [old] = await tx.select().from(expenses).where(owner).for("update");
      if (!old) return NextResponse.json({ ok: false, error: "Pengeluaran tidak ditemukan" }, { status: 404 });
      const next = { ...old, ...values };
      const warning = await guardSavings(tx, userId, request,
        { from: next.type, date: next.spentOn, amount: next.amount },
        { from: old.type, date: old.spentOn, amount: old.amount });
      if (warning) return warning;
      const [expense] = await tx.update(expenses).set(values).where(owner).returning();
      return NextResponse.json({ expense });
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal mengubah pengeluaran" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: ExpenseContext) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const denied = await guardDeletion(request, session.user.id);
  if (denied) return denied;
  const parsedId = entityIdSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false, error: "ID pengeluaran tidak valid" },
      { status: 400 },
    );
  }

  try {
    const [expense] = await db
      .delete(expenses)
      .where(
        and(
          eq(expenses.id, parsedId.data),
          eq(expenses.userId, session.user.id),
        ),
      )
      .returning({ id: expenses.id });

    if (!expense) {
      return NextResponse.json(
        { ok: false, error: "Pengeluaran tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal menghapus pengeluaran" },
      { status: 500 },
    );
  }
}
