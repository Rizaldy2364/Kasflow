import { calculateFunds, type FundInput, type Funds } from "./funds";
import type { ExpenseType } from "./expense-types";

export function fundPeriods(input: FundInput) {
  const { profile, end, firstMonth } = input;
  const periods = new Map<string, FundInput>();
  function period(date: string) {
    const ym = date.slice(0, 7);
    let group = periods.get(ym);
    if (!group) {
      group = { profile: { ...profile, carryOver: false }, firstMonth, end: date,
        inflows: [], expenses: [], transfers: [] };
      periods.set(ym, group);
    }
    if (date > group.end) group.end = date;
    return group;
  }
  if (firstMonth <= end.slice(0, 7)) period(firstMonth + "-01");
  for (const row of input.inflows) if (row.date <= end) period(row.date).inflows.push(row);
  for (const row of input.expenses) if (row.date <= end) period(row.date).expenses.push(row);
  for (const row of input.transfers) if (row.date <= end) period(row.date).transfers.push(row);
  const combined = calculateFunds({ ...input, profile: { ...profile, carryOver: true } });
  const months = Array.from(periods, ([ym, group]) => ({ ym, funds: calculateFunds(group) }))
    .sort((a, b) => b.ym.localeCompare(a.ym));
  return { combined, months };
}

export function transferPreview(funds: Funds<bigint | number | string>, from: ExpenseType, to: ExpenseType, amount: bigint) {
  const source = BigInt(funds.categories[from].remaining);
  const destination = BigInt(funds.categories[to].remaining);
  return {
    allowed: from !== to && amount > BigInt(0) && amount <= source,
    source, destination, sourceAfter: source - amount, destinationAfter: destination + amount,
  };
}
