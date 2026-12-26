import { getDayNameIndo } from "@/lib/format";

import type { ExpenseType } from "./expense-types";
export type { ExpenseType } from "./expense-types";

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

export function calcBalanceDelta<T extends Money>(appTotal: T, actualTotal: T) {
  return moneyLike(appTotal, BigInt(actualTotal) - BigInt(appTotal));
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
  let savings = BigInt(0);

  for (const item of expenses) {
    if (item.type === "fun") fun += BigInt(item.amount);
    else if (item.type === "savings") savings += BigInt(item.amount);
    else needs += BigInt(item.amount);
  }

  const total = needs + fun + savings;
  const sample = expenses[0]?.amount ?? 0;
  // Round cumulative boundaries so the three widths sum to exactly 100%.
  const percent = (part: bigint) => total ? Number((part * BigInt(100) + total / BigInt(2)) / total) : 0;
  const needsPct = percent(needs);
  const spentPct = percent(needs + fun);
  return {
    needsTotal: moneyLike(sample, needs),
    funTotal: moneyLike(sample, fun),
    total: moneyLike(sample, total),
    needsPct,
    funPct: spentPct - needsPct,
    savingsPct: total ? 100 - spentPct : 0,
    savingsTotal: moneyLike(sample, savings),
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

type BudgetInput = {
  monthIncomes: Money;
  targets: BudgetTargets;
  period?: string;
} & (
  | { expenses: ReadonlyArray<Pick<ExpenseEntry, "amount" | "type">> }
  | { byType: { needsTotal: Money; funTotal: Money } }
);

export function calcBudgetComparison(input: BudgetInput) {
  const income = BigInt(input.monthIncomes);
  const { targets, period = "bulan ini" } = input;
  const { needsTotal, funTotal, total } = calcTypeRatio<Money>("expenses" in input ? input.expenses : [
    { type: "needs", amount: BigInt(input.byType.needsTotal) },
    { type: "fun", amount: BigInt(input.byType.funTotal) },
  ]);
  const saving = calcMonthBalance({
    openingBalance: BigInt(0), monthIncomes: income,
    monthExpenses: BigInt(total), monthAdjustments: BigInt(0),
  });

  function compare(key: keyof BudgetTargets, name: string, actual: bigint) {
    const target = targets[key];
    const scaled = income * BigInt(target);
    // Compare before rounding, even for a one-rupiah difference.
    const difference = actual * BigInt(100) - scaled;
    const gap = key === "saving" ? -difference : difference;
    const pct = income > 0 ? Math.round(Number(actual) * 10000 / Number(income)) / 100 : 0;
    const sign = pct === target && difference !== BigInt(0) ? (difference > 0 ? ">" : "<") : "";
    const percent = sign + pct.toLocaleString("id-ID") + "%";
    const tone: "good" | "neutral" | "warning" = gap <= 0 ? "good" : key === "saving" ? "neutral" : "warning";
    const status = difference === BigInt(0) ? "Tepat sasaran" : difference > 0 ? "Di atas target" : "Di bawah target";
    return { key, name, actual, pct, percent, gap, tone, status, target,
      targetAmount: (scaled + BigInt(50)) / BigInt(100) };
  }

  const needs = compare("needs", "Kebutuhan", BigInt(needsTotal));
  const fun = compare("fun", "Hiburan", BigInt(funTotal));
  const rows = income > 0 ? [needs, fun, compare("saving", "Tabungan", saving)] : [];
  const priorities = rows.filter(row => row.gap > 0).sort((a, b) => Number(b.gap - a.gap));
  const tips = priorities.map(row => row.key === "saving"
    ? `Sisa pemasukan ${period} ${row.percent}, di bawah target tabungan ${row.target}%.`
    : `Pengeluaran ${row.name.toLowerCase()} ${period} ${row.percent} dari pemasukan, melebihi target ${row.target}%.`);
  if (rows.length && !tips.length) tips.push(`Pengeluaran dan tabungan ${period} sesuai target anggaran.`);

  return {
    needsPct: needs.pct, funPct: fun.pct, savingTargetPct: targets.saving,
    overNeeds: income > 0 && needs.gap > 0, overFun: income > 0 && fun.gap > 0,
    rows, priorities, tips,
  };
}
