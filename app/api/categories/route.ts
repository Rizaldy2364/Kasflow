import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { categories } from "@/db/schema";
import { createCategorySchema } from "@/lib/category-validation";
import { db } from "@/lib/db";
import { requireApiSession } from "@/lib/session";

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const query = Object.fromEntries(new URL(request.url).searchParams);
  if (!z.strictObject({}).safeParse(query).success) {
    return Response.json({ ok: false, error: "Filter kategori tidak valid" }, { status: 400 });
  }

  try {
    const rows = await db.select().from(categories)
      .where(and(eq(categories.userId, session.user.id), eq(categories.isArchived, false)))
      .orderBy(categories.id);
    return Response.json({ categories: rows });
  } catch {
    return Response.json({ ok: false, error: "Gagal memuat kategori" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const parsed = createCategorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ ok: false, error: "Data kategori tidak valid" }, { status: 400 });
  }

  try {
    const [category] = await db.insert(categories)
      .values({ ...parsed.data, userId: session.user.id })
      .returning();
    return Response.json({ category }, { status: 201 });
  } catch {
    return Response.json({ ok: false, error: "Gagal menyimpan kategori" }, { status: 500 });
  }
}
