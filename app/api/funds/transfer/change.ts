import { and, eq } from "drizzle-orm";
import { fundTransfers as table } from "@/db/schema";
import { withTransaction } from "@/lib/db";
import { guardDeletion, limitOperation, noQuery } from "@/lib/deletion";
import { fundLedger } from "@/lib/fund-ledger";
import { transferPreview } from "@/lib/fund-periods";
import { calculateFunds } from "@/lib/funds";
import { guardSavings } from "@/lib/savings-guard";
import { requireApiSession } from "@/lib/session";
import { entityIdSchema, transferFields, transferSchema } from "@/lib/transaction-validation";

const patch = transferFields.partial().refine(data => Object.keys(data).length > 0);
const error = (message: string, status = 400) => Response.json({ error: message }, { status });

export async function changeTransfer(request: Request, rawId?: string) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const userId = session.user.id;
  const deleting = request.method === "DELETE";
  const denied = deleting ? await guardDeletion(request, userId) : await limitOperation(userId, "transfer");
  if (denied) return denied;
  const id = entityIdSchema.safeParse(rawId).data;
  if (!noQuery(request) || (rawId !== undefined && !id)) return error("Parameter tidak valid.");
  const body = deleting ? null : await request.json().catch(() => null);
  const changes = (id ? patch : transferSchema).safeParse(body);
  if (!deleting && !changes.success) return error("Data pindah dana tidak valid.");
  try {
    return await withTransaction(async tx => {
      const owner = and(eq(table.userId, userId), eq(table.id, id ?? 0));
      const [old] = id ? await tx.select({ from: table.from, to: table.to, date: table.date,
        amount: table.amount, note: table.note }).from(table).where(owner).for("update") : [];
      if (id && !old) return error("Pindah dana tidak ditemukan.", 404);
      if (deleting) {
        await tx.delete(table).where(owner);
        return Response.json({ ok: true });
      }
      const parsed = transferSchema.safeParse({ ...old, ...changes.data });
      if (!parsed.success) return error("Periksa kategori dan nominal pindah dana.");
      const data = parsed.data;
      const { input } = await fundLedger(tx, userId, { date: data.date, exclude: id, lock: true });
      const preview = transferPreview(calculateFunds(input), data.from, data.to, BigInt(data.amount));
      if (!preview.allowed) return error("Nominal melebihi sisa dana asal pada tanggal ini.", 409);
      const warning = await guardSavings(tx, userId, request, data, old);
      if (warning) return warning;
      const [transfer] = id
        ? await tx.update(table).set(data).where(owner).returning({ id: table.id })
        : await tx.insert(table).values({ ...data, userId }).returning({ id: table.id });
      return Response.json({ transfer }, { status: id ? 200 : 201 });
    });
  } catch {
    return error("Pindah dana gagal diproses. Coba lagi.", 500);
  }
}
