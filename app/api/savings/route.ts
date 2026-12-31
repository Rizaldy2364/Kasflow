import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { savingsGoals as table } from "@/db/schema";
import { withTransaction } from "@/lib/db";
import { limitOperation, noQuery } from "@/lib/deletion";
import { fundLedger } from "@/lib/fund-ledger";
import { fundPeriods } from "@/lib/fund-periods";
import { allocationPreview, freeSavings, goalIcons, goalVersion, targetChange } from "@/lib/savings";
import { recordGoalChange } from "@/lib/savings-guard";
import { requireApiSession } from "@/lib/session";
import { summaryResponse } from "@/lib/summary";
import { rupiahAmountSchema } from "@/lib/transaction-validation";

const change = z.union([
  z.strictObject({ id: z.number().int().positive(), target: rupiahAmountSchema }),
  z.strictObject({ id: z.number().int().positive(), icon: z.enum(goalIcons) }),
  z.strictObject({ name: z.string().trim().min(1).max(40), target: rupiahAmountSchema, icon: z.enum(goalIcons) }),
  z.strictObject({ id: z.number().int().positive(), release: z.boolean(), amount: rupiahAmountSchema,
    previous: z.number().int().nonnegative().safe() }),
]);
const error = (message: string, status: number) => Response.json({ error: message }, { status });

async function savings(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const userId = session.user.id;
  const writing = request.method === "POST";
  if (!noQuery(request)) return error("Parameter tidak valid.", 400);
  const data = writing ? change.safeParse(await request.json().catch(() => null)).data : null;
  if (writing) {
    if (!data) return error("Periksa nama target dan nominal.", 400);
    const denied = await limitOperation(userId, "goals");
    if (denied) return denied;
  }
  try {
    return await withTransaction(async tx => {
      // Serialize reservations on the same account lock as transfers.
      const { input } = await fundLedger(tx, userId, { lock: writing });
      const { combined, months } = fundPeriods(input);
      const total = combined.categories.savings.remaining;
      const owner = and(eq(table.userId, userId), isNull(table.deletedAt));
      const fields = { id: table.id, name: table.name, icon: table.icon, target: table.target, amount: table.amount };
      const goals = await tx.select(fields).from(table).where(owner).orderBy(table.id);
      if (data && "name" in data) {
        const [created] = await tx.insert(table).values({ ...data, userId }).returning(fields);
        goals.push(created);
      } else if (data && "target" in data) {
        const goal = goals.find(item => item.id === data.id);
        if (!goal || request.headers.get("If-Match") !== goalVersion(goal))
          return error("Target sudah berubah. Muat ulang halaman sebelum melanjutkan.", 409);
        const { release, balance } = targetChange(goal, data.target);
        // Release any excess before lowering the limit to satisfy the balance constraint.
        if (release) {
          await recordGoalChange(tx, { userId, goalId: goal.id, amount: release, balance, kind: "release" });
          goal.amount = balance;
        }
        await tx.update(table).set({ target: data.target }).where(and(owner, eq(table.id, goal.id)));
        goal.target = data.target;
      } else if (data && "icon" in data) {
        const goal = goals.find(item => item.id === data.id);
        if (!goal) return error("Target tidak ditemukan.", 404);
        await tx.update(table).set({ icon: data.icon }).where(and(owner, eq(table.id, goal.id)));
        goal.icon = data.icon;
      } else if (data) {
        const goal = goals.find(item => item.id === data.id);
        const preview = goal && allocationPreview(goal, freeSavings(total, goals), data.release, data.amount);
        if (!goal || goal.amount !== data.previous || preview?.after == null) {
          return error("Saldo atau target berubah. Muat ulang halaman sebelum melanjutkan.", 409);
        }
        goal.amount = preview.after;
        await recordGoalChange(tx, { userId, goalId: goal.id, amount: data.amount,
          balance: goal.amount, kind: data.release ? "release" : "deposit" });
      }
      return summaryResponse({ total, goals, months });
    });
  } catch {
    return error("Tabungan gagal diproses. Coba lagi.", 500);
  }
}

export { savings as GET, savings as POST };
