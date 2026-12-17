import type { Transaction } from "@/components/transaction-row";
import { calcTotalMoney } from "./finance";
import { formatDateIndo } from "./format";

export type Period = "week" | "month" | "year";

export function monthLabel(ym: string) {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(ym + "-01T00:00:00Z"));
}

// Dates are already local calendar days. UTC arithmetic avoids DST and browser offsets.
export function periodRange(period: Period, date: string) {
  const start = new Date(date + "T00:00:00Z");
  if (period === "week") start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  else if (period === "month") start.setUTCDate(1);
  else start.setUTCMonth(0, 1);
  const shift = (direction: number) => {
    const value = new Date(start);
    if (period === "week") value.setUTCDate(value.getUTCDate() + direction * 7);
    else value.setUTCMonth(value.getUTCMonth() + direction * (period === "year" ? 12 : 1));
    return value;
  };
  const iso = (value: Date) => value.toISOString().slice(0, 10);
  const from = iso(start);
  const next = shift(1);
  const to = iso(new Date(next.getTime() - 86400000));
  const first = formatDateIndo(from).split(" ");
  const short = from.slice(0, 7) === to.slice(0, 7) ? first[0]
    : from.slice(0, 4) === to.slice(0, 4) ? first.slice(0, 2).join(" ") : first.join(" ");
  const label = period === "week" ? short + "–" + formatDateIndo(to)
    : period === "year" ? from.slice(0, 4) : monthLabel(from.slice(0, 7));
  return { from, to, label, previous: iso(shift(-1)), next: iso(next) };
}

export function totals(rows: Transaction[], includeAdjustments = true) {
  const sum = (kind: Transaction["kind"]) => rows.reduce((acc, item) =>
    item.kind === kind ? acc + BigInt(item.amount) : acc, BigInt(0));
  const income = sum("income");
  const expense = sum("expense");
  const adjustment = includeAdjustments ? sum("adjustment") : BigInt(0);
  const net = calcTotalMoney({
    openingBalance: BigInt(0), totalIncomes: income, totalExpenses: expense, totalAdjustments: adjustment,
  });
  return { income, expense, adjustment, net };
}

export function groups(rows: Transaction[], annual: boolean) {
  const grouped = new Map<string, Transaction[]>();
  for (const row of rows) {
    const key = annual ? row.date.slice(0, 7) : row.date;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(row);
  }
  let offset = 0;
  return Array.from(grouped, ([date, items]) => {
    const group = { date, items, offset, ...totals(items, false) };
    offset += items.length;
    return group;
  });
}
