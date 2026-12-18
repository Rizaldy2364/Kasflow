import { guardDeletion } from "@/lib/deletion";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { incomes } from "@/db/schema";
import { db } from "@/lib/db";
import {
  entityIdSchema,
  updateIncomeSchema,
} from "@/lib/transaction-validation";
import { requireApiSession } from "@/lib/session";

type IncomeContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: IncomeContext) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const parsedId = entityIdSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false, error: "ID pemasukan tidak valid" },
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

  const parsed = updateIncomeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Data pemasukan tidak valid" },
      { status: 400 },
    );
  }

  try {
    const [income] = await db
      .update(incomes)
      .set(parsed.data)
      .where(
        and(
          eq(incomes.id, parsedId.data),
          eq(incomes.userId, session.user.id),
        ),
      )
      .returning();

    if (!income) {
      return NextResponse.json(
        { ok: false, error: "Pemasukan tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json({ income });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal mengubah pemasukan" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: IncomeContext) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const denied = await guardDeletion(request, session.user.id);
  if (denied) return denied;
  const parsedId = entityIdSchema.safeParse((await params).id);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false, error: "ID pemasukan tidak valid" },
      { status: 400 },
    );
  }

  try {
    const [income] = await db
      .delete(incomes)
      .where(
        and(
          eq(incomes.id, parsedId.data),
          eq(incomes.userId, session.user.id),
        ),
      )
      .returning({ id: incomes.id });

    if (!income) {
      return NextResponse.json(
        { ok: false, error: "Pemasukan tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal menghapus pemasukan" },
      { status: 500 },
    );
  }
}
