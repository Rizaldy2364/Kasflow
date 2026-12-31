import { and, eq, isNull } from "drizzle-orm";
import { savingsGoals, settings } from "@/db/schema";
import { withTransaction } from "@/lib/db";
import { guardDeletion } from "@/lib/deletion";
import { goalVersion } from "@/lib/savings";
import { recordGoalChange } from "@/lib/savings-guard";
import { requireApiSession } from "@/lib/session";
import { entityIdSchema } from "@/lib/transaction-validation";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const userId = session.user.id;
  const denied = await guardDeletion(request, userId);
  if (denied) return denied;
  const id = entityIdSchema.safeParse((await params).id).data;
  if (!id) return Response.json({ error: "Target tidak valid." }, { status: 400 });
  try {
    return await withTransaction(async tx => {
      // Match the account lock used when allocating funds or spending from a goal.
      await tx.select({ id: settings.userId }).from(settings).where(eq(settings.userId, userId)).for("update");
      const owner = and(eq(savingsGoals.userId, userId), eq(savingsGoals.id, id), isNull(savingsGoals.deletedAt));
      const [goal] = await tx.select().from(savingsGoals).where(owner).for("update");
      if (!goal) return Response.json({ error: "Target tidak ditemukan." }, { status: 404 });
      if (request.headers.get("If-Match") !== goalVersion(goal))
        return Response.json({ error: "Saldo atau target berubah. Muat ulang halaman." }, { status: 409 });
      if (goal.amount) {
        await recordGoalChange(tx, { userId, goalId: id, amount: goal.amount, balance: 0, kind: "release" });
      }
      // Keep the goal as a reference for past activity.
      await tx.update(savingsGoals).set({ deletedAt: new Date() }).where(owner);
      return Response.json({ ok: true });
    });
  } catch {
    return Response.json({ error: "Target gagal dihapus." }, { status: 500 });
  }
}
