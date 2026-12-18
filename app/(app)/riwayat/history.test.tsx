import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TransactionRow, type Transaction } from "@/components/transaction-row";
import { groups, periodRange, totals } from "@/lib/history";

const date = "2026-12-17";
const adjustment = {
  id: 1, kind: "adjustment", date, amount: -300000, delta: -300000,
  appTotal: 900000, actualTotal: 600000,
} satisfies Transaction;

it("subtotal mengecualikan penyesuaian satu tanggal meski tampilan dibatasi", () => {
  const rows: Transaction[] = [
    adjustment,
    { id: 1, kind: "income", date, amount: 1000000, source: "salary", note: null },
    { id: 1, kind: "expense", date, amount: 100000, type: "needs", categoryId: 1, name: "Makan", note: null },
    { ...adjustment, id: 2, date: "2026-12-16" },
  ];
  const days = groups(rows, false);
  expect(days[0].net).toBe(BigInt(900000));
  expect(days[1].net).toBe(BigInt(0));
  expect(groups(rows, true)[0]).toMatchObject({ income: BigInt(1000000), expense: BigInt(100000) });
});

it.each([
  ["week", "2026-12-28", "2027-01-03", -50],
  ["month", "2027-01-01", "2027-01-31", -150],
  ["year", "2027-01-01", "2027-12-31", -70],
] as const)("ringkasan %s sesuai transaksi dan filter", (period, from, to, net) => {
  const range = periodRange(period, "2027-01-01");
  expect(range).toMatchObject({ from, to });
  const rows: Transaction[] = [
    { id: 1, kind: "income", date: "2026-12-28", amount: 100, source: "salary", note: null },
    { id: 2, kind: "expense", date: "2027-01-01", amount: 120, type: "needs", categoryId: 1, name: "Makan", note: null },
    { ...adjustment, date: "2027-01-03", amount: -30, delta: -30 },
    { id: 3, kind: "income", date: "2027-12-31", amount: 80, source: "salary", note: null },
  ];
  const visible = rows.filter(row => row.date >= range.from && row.date <= range.to);
  expect(totals(visible).net).toBe(BigInt(net));
  for (const kind of ["income", "expense", "adjustment"] as const) {
    const filtered = visible.filter(row => row.kind === kind);
    const sum = filtered.reduce((n, row) => n + BigInt(row.amount), BigInt(0));
    expect(totals(filtered).net).toBe(kind === "expense" ? -sum : sum);
  }
});

it("minggu dimulai Senin saat bulan berganti", () => {
  expect(periodRange("week", "2026-11-01")).toMatchObject({
    from: "2026-10-26", to: "2026-11-01", next: "2026-11-02",
  });
});

it("penyesuaian dapat diubah di daftar yang bisa diedit", () => {
  const html = renderToStaticMarkup(<TransactionRow item={adjustment} onEdit={() => {}} />);
  expect(html).not.toContain("dari Rp");
  expect(html).toContain("<button");
});
