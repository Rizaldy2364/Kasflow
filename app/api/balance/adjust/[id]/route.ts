import { guardDeletion } from "@/lib/deletion";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { balanceAdjustments } from "@/db/schema";
import { db } from "@/lib/db";
import { requireApiSession } from "@/lib/session";
import { entityIdSchema, isoDateSchema } from "@/lib/transaction-validation";

const changes = z.strictObject({
  delta: z.int().refine(value => value !== 0).optional(),
  adjustedOn: isoDateSchema.refine(date => !date.startsWith("0000")).optional(),
}).refine(data => Object.keys(data).length > 0);

type Context = { params: Promise<{ id: string }> };

async function mutate(request: Request, { params }: Context) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;
  if (request.method === "DELETE") {
    const denied = await guardDeletion(request, session.user.id);
    if (denied) return denied;
  }
  const id = entityIdSchema.safeParse((await params).id);
  if (!id.success) return Response.json({ error: "ID tidak valid" }, { status: 400 });

  const owned = and(eq(balanceAdjustments.id, id.data), eq(balanceAdjustments.userId, session.user.id));
  try {
    let query;
    if (request.method === "PATCH") {
      const parsed = changes.safeParse(await request.json().catch(() => null));
      if (!parsed.success) return Response.json({ error: "Selisih atau tanggal tidak valid" }, { status: 400 });
      query = db.update(balanceAdjustments).set(parsed.data).where(owned).returning({ id: balanceAdjustments.id });
    } else {
      query = db.delete(balanceAdjustments).where(owned).returning({ id: balanceAdjustments.id });
    }
    const [row] = await query;
    if (!row) return Response.json({ error: "Penyesuaian tidak ditemukan" }, { status: 404 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Gagal memperbarui penyesuaian" }, { status: 500 });
  }
}

export { mutate as PATCH, mutate as DELETE };
