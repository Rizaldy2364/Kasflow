import { expenseTypes, type ExpenseType } from "./expense-types";
import type { Allocation } from "./settings";

const zero = BigInt(0);
const hundred = BigInt(100);

export function splitFunds(amount: bigint, allocation: Allocation) {
  // BigInt division truncates toward zero, including for negative adjustments.
  const fun = amount * BigInt(allocation.pctFun) / hundred;
  const savings = amount * BigInt(allocation.pctSaving) / hundred;
  return { needs: amount - fun - savings, fun, savings };
}

export type Funds<T = bigint> = {
  mode: "all" | "month";
  categories: Record<ExpenseType, { incoming: T; spent: T; remaining: T; percentage: number }>;
  totalRemaining: T;
};

type Entry = { date: string; amount: bigint };
export type FundInput = {
  end: string;
  firstMonth: string;
  profile: Allocation & { carryOver: boolean; openingBalance: bigint; openingAllocation: Allocation };
  inflows: (Entry & { allocation: Allocation })[];
  expenses: (Entry & { type: ExpenseType })[];
  transfers: (Entry & { from: ExpenseType; to: ExpenseType })[];
};

export function calculateFunds({ end, firstMonth, profile, inflows, expenses, transfers }: FundInput): Funds {
  const month = end.slice(0, 7);
  const all = profile.carryOver;
  const included = (date: string) => date <= end && (all || date.startsWith(month));
  const incoming = splitFunds(all || month === firstMonth ? profile.openingBalance : zero, profile.openingAllocation);
  for (const row of inflows) {
    if (!included(row.date)) continue;
    const split = splitFunds(row.amount, row.allocation);
    for (const key of expenseTypes) incoming[key] += split[key];
  }
  for (const row of transfers) {
    if (!included(row.date)) continue;
    incoming[row.from] -= row.amount;
    incoming[row.to] += row.amount;
  }
  const spent = { needs: zero, fun: zero, savings: zero };
  for (const row of expenses) if (included(row.date)) spent[row.type] += row.amount;

  function category(key: ExpenseType, percentage: number) {
    return { incoming: incoming[key], spent: spent[key], remaining: incoming[key] - spent[key], percentage };
  }
  const categories = {
    needs: category("needs", profile.pctNeeds),
    fun: category("fun", profile.pctFun),
    savings: category("savings", profile.pctSaving),
  };
  const totalRemaining = expenseTypes.reduce((sum, key) => sum + categories[key].remaining, zero);
  return { mode: all ? "all" : "month", categories, totalRemaining };
}

// Compare against calcTotalMoney for the same closing date.
export function fundsMatchTotal(funds: Funds, totalMoney: bigint) {
  return funds.mode === "all" && funds.totalRemaining === totalMoney &&
    expenseTypes.reduce((sum, key) => sum + funds.categories[key].remaining, zero) === totalMoney;
}

export function fundChart(funds: Funds<number | string | bigint>) {
  const rows = expenseTypes.map(key => {
    const category = funds.categories[key];
    const incoming = BigInt(category.incoming);
    const remaining = BigInt(category.remaining);
    const spent = BigInt(category.spent);
    const used = incoming > zero ? (spent * hundred + incoming / BigInt(2)) / incoming : null;
    return { key, incoming, remaining, percentage: category.percentage, used,
      width: used === null ? (spent > zero ? 100 : 0) : Math.min(100, Number(used)),
      positive: remaining > zero ? remaining : zero };
  });
  const total = rows.reduce((sum, row) => sum + row.positive, zero);
  let offset = 0;
  return rows.map(row => {
    const share = total ? Number(row.positive) / Number(total) * 100 : 0;
    const segment = { ...row, share, offset };
    offset += share;
    return segment;
  });
}

export function interpolateRupiah(start: bigint, end: bigint, progress: number) {
  return start + (end - start) * BigInt(Math.round(progress * 1000000)) / BigInt(1000000);
}
