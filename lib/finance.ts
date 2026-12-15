import { getDayNameIndo } from "@/lib/format";

export type ExpenseType = "needs" | "fun";

export interface ExpenseEntry {
  amount: number;
  type: ExpenseType;
  spentOn: string;
}

export interface BudgetTargets {
  needs: number;
  fun: number;
  saving: number;
}

export function calcTotalMoney(input: {
  openingBalance: number;
  totalIncomes: number;
  totalExpenses: number;
  totalAdjustments: number;
}): number {
  return (
    input.openingBalance +
    input.totalIncomes -
    input.totalExpenses +
    input.totalAdjustments
  );
}

export function calcBalanceDelta(
  appTotal: number,
  actualTotal: number,
): number {
  return actualTotal - appTotal;
}

export function calcMonthOpeningBalance(input: {
  carryOver: boolean;
  previousEndTotal: number;
}): number {
  return input.carryOver ? input.previousEndTotal : 0;
}

export function calcMonthBalance(input: {
  openingBalance: number;
  monthIncomes: number;
  monthExpenses: number;
  monthAdjustments: number;
}): number {
  return (
    input.openingBalance +
    input.monthIncomes -
    input.monthExpenses +
    input.monthAdjustments
  );
}

export function calcTypeRatio(expenses: ReadonlyArray<Pick<ExpenseEntry, "amount" | "type">>) {
  let needsTotal = 0;
  let funTotal = 0;

  for (const item of expenses) {
    if (item.type === "fun") funTotal += item.amount;
    else needsTotal += item.amount;
  }

  const total = needsTotal + funTotal;
  if (total === 0) {
    return { needsTotal: 0, funTotal: 0, total: 0, needsPct: 0, funPct: 0 };
  }

  const needsPct = Math.round((needsTotal / total) * 100);
  return {
    needsTotal,
    funTotal,
    total,
    needsPct,
    funPct: 100 - needsPct,
  };
}

export function findMostExpensiveWeekday(
  expenses: ReadonlyArray<Pick<ExpenseEntry, "amount" | "spentOn">>,
): { day: string; amount: number } | null {
  if (expenses.length === 0) return null;

  const totals = new Map<string, number>();
  for (const item of expenses) {
    const day = getDayNameIndo(item.spentOn);
    totals.set(day, (totals.get(day) ?? 0) + item.amount);
  }

  let best: { day: string; amount: number } | null = null;
  for (const [day, amount] of totals) {
    if (amount > 0 && (!best || amount > best.amount)) {
      best = { day, amount };
    }
  }
  return best;
}

export function calcBudgetComparison(input: {
  monthIncomes: number;
  expenses: ReadonlyArray<Pick<ExpenseEntry, "amount" | "type">>;
  targets: BudgetTargets;
}) {
  const { needsTotal, funTotal, total } = calcTypeRatio(input.expenses);

  if (input.monthIncomes <= 0) {
    return {
      needsPct: 0,
      funPct: 0,
      savingTargetPct: input.targets.saving,
      overNeeds: false,
      overFun: false,
      tips: [] as string[],
    };
  }

  const needsPct = Math.round((needsTotal / input.monthIncomes) * 100);
  const funPct = Math.round((funTotal / input.monthIncomes) * 100);
  const overNeeds = needsPct > input.targets.needs;
  const overFun = funPct > input.targets.fun;

  const tips: string[] = [];
  if (overFun) {
    tips.push(
      `Pengeluaran hiburan bulan ini ${funPct}% dari pemasukan, melebihi target ${input.targets.fun}%.`,
    );
  }
  if (overNeeds) {
    tips.push(
      `Pengeluaran kepentingan bulan ini ${needsPct}% dari pemasukan, melebihi target ${input.targets.needs}%.`,
    );
  }
  if (!overFun && !overNeeds && total > 0) {
    tips.push("Pengeluaran bulan ini masih sesuai target anggaran.");
  }

  return {
    needsPct,
    funPct,
    savingTargetPct: input.targets.saving,
    overNeeds,
    overFun,
    tips,
  };
}
