import type { savingsGoals } from "@/db/schema";

export type Goal = Omit<typeof savingsGoals.$inferSelect, "userId" | "deletedAt">;

export function targetChange(goal: Goal, target: number) {
  const release = Math.max(0, goal.amount - target);
  return { release, balance: goal.amount - release };
}

export function goalVersion(goal: Pick<Goal, "id" | "amount" | "target">) {
  return '"' + [goal.id, goal.amount, goal.target].join("-") + '"';
}
export const goalIcons = [
  "motor", "laptop", "shopping", "shop", "wedding", "home",
  "travel", "study", "health", "emergency", "phone", "other",
] as const;

// An allocation earmarks existing savings. It never changes the ledger.
export function freeSavings(total: bigint, goals: Pick<Goal, "amount">[]) {
  return goals.reduce((left, goal) => left - BigInt(goal.amount), total);
}

export type SavingsWarning = {
  required: string;
  remaining: string;
  goals: Pick<Goal, "id" | "name" | "amount">[];
};

// Use selected goals in order, taking only what is still needed from the last one.
export function savingsPlan(warning: SavingsWarning, ids: number[]) {
  let left = BigInt(warning.required);
  const available = new Map(warning.goals.map(goal => [goal.id, goal.amount]));
  const changes = [];
  for (const id of ids) {
    const before = available.get(id);
    if (!before || left <= 0) continue;
    available.delete(id);
    const taken = BigInt(before) > left ? Number(left) : before;
    changes.push({ id, before, taken, after: before - taken });
    left -= BigInt(taken);
  }
  return { changes, left };
}

export function allocationPreview(goal: Goal, free: bigint, release: boolean, amount: number) {
  const limit = release ? goal.amount : Math.max(0, Math.min(goal.target - goal.amount, Number(free)));
  const after = amount > 0 && amount <= limit ? goal.amount + (release ? -amount : amount) : null;
  return { limit, after };
}

const progressFormat = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 1 });

export function goalProgress({ amount, target }: Goal) {
  const label = progressFormat.format(amount / target);
  if (amount > 0 && label === "0%") return "<0,1%";
  if (amount < target && label === "100%") return ">99,9%";
  return label;
}
