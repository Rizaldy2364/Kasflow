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

type Money = number | bigint;

// Preserve the number API for existing callers and exact bigint totals for reports.
function moneyLike<T extends Money>(sample: T, value: bigint): T extends bigint ? bigint : number;
function moneyLike(sample: Money, value: bigint) {
  return typeof sample === "bigint" ? value : Number(value);
}

export function calcTotalMoney<T extends Money>(input: {
  openingBalance: T;
  totalIncomes: T;
  totalExpenses: T;
  totalAdjustments: T;
}) {
  return moneyLike(input.openingBalance,
    BigInt(input.openingBalance) + BigInt(input.totalIncomes) -
    BigInt(input.totalExpenses) + BigInt(input.totalAdjustments));
}

export function calcBalanceDelta(
  appTotal: number,
  actualTotal: number,
): number {
  return actualTotal - appTotal;
}

export function calcMonthOpeningBalance<T extends Money>(input: {
  carryOver: boolean;
  previousEndTotal: T;
}) {
  return input.carryOver ? input.previousEndTotal : moneyLike(input.previousEndTotal, BigInt(0));
}

export function calcMonthBalance<T extends Money>(input: {
  openingBalance: T;
  monthIncomes: T;
  monthExpenses: T;
  monthAdjustments: T;
}) {
  return calcTotalMoney({
    openingBalance: input.openingBalance,
    totalIncomes: input.monthIncomes,
    totalExpenses: input.monthExpenses,
    totalAdjustments: input.monthAdjustments,
  });
}

export function calcTypeRatio<T extends Money = number>(
  expenses: ReadonlyArray<{ amount: T; type: ExpenseType }>,
) {
  let needs = BigInt(0);
  let fun = BigInt(0);

  for (const item of expenses) {
    if (item.type === "fun") fun += BigInt(item.amount);
    else needs += BigInt(item.amount);
  }

  const total = needs + fun;
  const sample = expenses[0]?.amount ?? 0;
  const needsPct = total ? Math.round((Number(needs) / Number(total)) * 100) : 0;
  return {
    needsTotal: moneyLike(sample, needs),
    funTotal: moneyLike(sample, fun),
    total: moneyLike(sample, total),
    needsPct,
    funPct: total ? 100 - needsPct : 0,
  };
}

export function findMostExpensiveWeekday<T extends Money = number>(
  expenses: ReadonlyArray<{ amount: T; spentOn: string }>,
) {
  if (expenses.length === 0) return null;

  const totals = new Map<string, bigint>();
  for (const item of expenses) {
    const day = getDayNameIndo(item.spentOn);
    totals.set(day, (totals.get(day) ?? BigInt(0)) + BigInt(item.amount));
  }

  let best: { day: string; amount: bigint } | null = null;
  for (const [day, amount] of totals) {
    if (amount > 0 && (!best || amount > best.amount)) {
      best = { day, amount };
    }
  }
  return best && { day: best.day, amount: moneyLike(expenses[0].amount, best.amount) };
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
