import { and, eq } from "drizzle-orm";
import { categories } from "@/db/schema";
import { updateCategorySchema } from "@/lib/category-validation";
import { db } from "@/lib/db";
import { requireApiSession } from "@/lib/session";
import { entityIdSchema } from "@/lib/transaction-validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const id = entityIdSchema.safeParse((await params).id);
  const changes = updateCategorySchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !changes.success) {
    return Response.json({ ok: false, error: "Data kategori tidak valid" }, { status: 400 });
  }

  try {
    const [category] = await db.update(categories)
      .set(changes.data)
      .where(and(eq(categories.id, id.data), eq(categories.userId, session.user.id)))
      .returning();
    if (!category) {
      return Response.json({ ok: false, error: "Kategori tidak ditemukan" }, { status: 404 });
    }
    return Response.json({ category });
  } catch {
    return Response.json({ ok: false, error: "Gagal mengubah kategori" }, { status: 500 });
  }
}
