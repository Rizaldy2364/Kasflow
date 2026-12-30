import { and, eq, gt, isNull } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";
import { z } from "zod";
import { savingsActivity, savingsGoals } from "@/db/schema";
import { fundLedger } from "./fund-ledger";
import { calculateFunds } from "./funds";
import { freeSavings, savingsPlan, type SavingsWarning } from "./savings";

type Movement = { amount: number; date: string; from: string; to?: string };

// The caller holds the account lock. A failed history write also rolls back the balance.
export async function recordGoalChange(tx: NeonDatabase, change: typeof savingsActivity.$inferInsert) {
  await tx.update(savingsGoals).set({ amount: change.balance }).where(and(
    eq(savingsGoals.userId, change.userId), eq(savingsGoals.id, change.goalId),
  ));
  await tx.insert(savingsActivity).values(change);
}

const approval = z.object({
  remaining: z.string(),
  changes: z.array(z.object({ id: z.number().int(), before: z.number().int(), taken: z.number().int(), after: z.number().int() })),
});

// Run inside the same transaction as the expense or transfer.
export async function guardSavings(tx: NeonDatabase, userId: string, request: Request, next: Movement, old?: Movement) {
  if (next.from !== "savings" && old?.to !== "savings") return;
  const { input, today } = await fundLedger(tx, userId, { lock: true });
  const debit = (row?: Movement) => !row || row.date > today ? BigInt(0)
    : BigInt(row.from === "savings" ? row.amount : row.to === "savings" ? -row.amount : 0);
  const extra = debit(next) - debit(old);
  if (extra <= 0) return;
  const owner = and(eq(savingsGoals.userId, userId), isNull(savingsGoals.deletedAt));
  const goals = await tx.select({ id: savingsGoals.id, name: savingsGoals.name, amount: savingsGoals.amount })
    .from(savingsGoals).where(and(owner, gt(savingsGoals.amount, 0))).orderBy(savingsGoals.id);
  if (!goals.length) return;
  const total = calculateFunds({ ...input, profile: { ...input.profile, carryOver: true } }).categories.savings.remaining;
  const free = freeSavings(total, goals);
  if (extra <= free) return;
  const needed = extra - (free > 0 ? free : BigInt(0));
  const reserved = total - free;
  const warning: SavingsWarning = { required: String(needed > reserved ? reserved : needed), remaining: String(total - extra), goals };
  const ask = () => Response.json({ warning, error: "Konfirmasi penggunaan dana target." },
    { status: 409, headers: { "Cache-Control": "private, no-store" } });
  let raw: unknown;
  try { raw = JSON.parse(request.headers.get("X-Savings-Approval") ?? "null"); } catch { return ask(); }
  const accepted = approval.safeParse(raw).data;
  if (!accepted || accepted.remaining !== warning.remaining) return ask();
  const { changes, left } = savingsPlan(warning, accepted.changes.map(row => row.id));
  if (left || JSON.stringify(changes) !== JSON.stringify(accepted.changes)) return ask();
  for (const change of changes) {
    await recordGoalChange(tx, { userId, goalId: change.id, amount: change.taken,
      balance: change.after, kind: next.to ? "transfer" : "expense" });
  }
}
