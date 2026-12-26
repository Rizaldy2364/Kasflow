import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { incomes, settings } from "@/db/schema";
import { db } from "@/lib/db";
import {
  createIncomeSchema,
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
      { ok: false, error: "Filter pemasukan tidak valid" },
      { status: 400 },
    );
  }

  const filters = [eq(incomes.userId, session.user.id)];
  if (query.data.from) filters.push(gte(incomes.receivedOn, query.data.from));
  if (query.data.to) filters.push(lte(incomes.receivedOn, query.data.to));

  try {
    const rows = await db
      .select()
      .from(incomes)
      .where(and(...filters))
      .orderBy(desc(incomes.receivedOn), desc(incomes.createdAt));

    return NextResponse.json({ incomes: rows });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal memuat pemasukan" },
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

  const parsed = createIncomeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Data pemasukan tidak valid" },
      { status: 400 },
    );
  }

  try {
    const [income] = await db
      .insert(incomes)
      .values({
        ...parsed.data, userId: session.user.id,
        allocation: sql`(SELECT jsonb_build_object('pctNeeds', pct_needs, 'pctFun', pct_fun, 'pctSaving', pct_saving)
          FROM ${settings} WHERE user_id = ${session.user.id} FOR SHARE)`,
      })
      .returning();

    return NextResponse.json({ income }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan pemasukan" },
      { status: 500 },
    );
  }
}
