import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TransactionRow, type Transaction } from "@/components/transaction-row";
import { groupDays } from "./history";

const date = "2026-12-17";
const adjustment = {
  id: 1, kind: "adjustment", date, amount: -300000, delta: -300000,
  appTotal: 900000, actualTotal: 600000,
} satisfies Transaction;

it("subtotal mencakup semua baris satu tanggal meski tampilan dibatasi", () => {
  const rows: Transaction[] = [
    adjustment,
    { id: 1, kind: "income", date, amount: 1000000, source: "salary", note: null },
    { id: 1, kind: "expense", date, amount: 100000, type: "needs", categoryId: 1, name: "Makan", note: null },
    { ...adjustment, id: 2, date: "2026-12-16" },
  ];
  const days = groupDays(rows, 2);
  expect(days[0].subtotal).toBe(BigInt(600000));
  expect(days[0].visible).toHaveLength(2);
  expect(days[1].visible).toHaveLength(0);
  expect(groupDays(rows, 30)[1].subtotal).toBe(BigInt(-300000));
  expect(groupDays(rows.filter(r => r.kind === "expense"), 30)[0].subtotal).toBe(BigInt(-100000));
});

it("penyesuaian tetap hanya baca di daftar yang bisa diedit", () => {
  const html = renderToStaticMarkup(<TransactionRow item={adjustment} onEdit={() => {}} />);
  expect(html).toContain("dari Rp 900.000 ke Rp 600.000");
  expect(html).not.toMatch(/<button|<a /);
});
