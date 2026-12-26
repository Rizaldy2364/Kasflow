import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { YearSummary } from "@/lib/use-month-summary";
import { Annual } from "./annual";

const months = Array.from({ length: 12 }, (_, i) => ({
  ym: "2026-" + String(i + 1).padStart(2, "0"),
  amount: i === 2 ? 120000 : i === 3 ? 30000 : 0,
}));

const summary: YearSummary = {
  y: "2026", currentMonth: "2026-04", eligibleMonths: 2, hasTransactions: true,
  totalExpenses: 150000, months, cheapestMonth: months[3], mostExpensiveMonth: months[2],
  topCategories: [{ categoryId: 5, name: "Makan", amount: 150000 }], totalAdjustments: -5000,
};

it("menampilkan 12 bulan, tanpa nominal atau titik untuk bulan mendatang", () => {
  const previous = { ...summary, y: "2025", totalExpenses: 100000 };
  const html = renderToStaticMarkup(<Annual data={{ summary, previous }} open={() => {}} />);
  const monthList = html.split("Rincian bulanan")[1].split("</ol>")[0];
  expect(monthList.match(/<button/g)).toHaveLength(12);
  expect(html.match(/<button disabled/g)).toHaveLength(8);
  expect(html).toContain("Naik Rp 50.000 (50%) dari 2025");
  expect(html).toContain("−Rp 5.000");
  expect(html).toContain("120rb");
  const description = html.match(/role="img" aria-label="([^"]+)"/)?.[1];
  expect(description).toContain("April Rp 30.000");
  expect(description).not.toContain("Mei");
});

it("tidak memberi peringkat pada bulan pertama", () => {
  const first = {
    ...summary, eligibleMonths: 1, currentMonth: "2026-03",
    cheapestMonth: null, mostExpensiveMonth: null, totalAdjustments: null,
  };
  const html = renderToStaticMarkup(<Annual data={{ summary: first }} open={() => {}} />);
  expect(html).toContain("dua bulan");
  expect(html).not.toMatch(/Paling hemat|Paling boros|Penyesuaian saldo|120rb/);
});

it("menyediakan skeleton tanpa angka pada tiap bagian", () => {
  const html = renderToStaticMarkup(<Annual open={() => {}} />);
  expect(html).toContain("Memuat laporan tahunan");
  expect(html).not.toContain("Rp ");
});
