import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { MonthSummary } from "../beranda/dashboard";
import { Monthly } from "./report";

const today = "2027-01-02";
const empty: MonthSummary = {
  ym: "2027-01", totalMoney: 0, monthOpeningBalance: 0, monthBalance: 0,
  totalIncomes: 0, totalExpenses: 0, totalAdjustments: 0, adjustments: [],
  byType: { needsTotal: 0, funTotal: 0, needsPct: 0, funPct: 0 },
  byDay: [{ date: today, amount: 0 }], byCategory: [],
  mostExpensiveWeekday: null, recentTransactions: [],
};

function render(amount: number | string, last: number | string) {
  const summary: MonthSummary = {
    ...empty, totalExpenses: amount,
    byType: { ...empty.byType, needsTotal: amount, needsPct: 100 },
    byDay: [{ date: today, amount }],
    byCategory: [{ categoryId: 1, name: "Makan", amount }],
    mostExpensiveWeekday: { day: "Sabtu", amount },
  };
  const previous = { ...empty, ym: "2026-12", totalExpenses: last };
  return renderToStaticMarkup(<Monthly data={{ today, summary, previous }} />);
}

it("membandingkan pengeluaran lintas tahun tanpa membagi dengan nol", () => {
  expect(render(15000, 10000)).toContain("Naik Rp 5.000 (50%) dari Desember 2026");
  expect(render(15000, 20000)).toContain("Turun Rp 5.000 (25%) dari Desember 2026");
  expect(render(15000, 15000)).toContain("Sama dengan Desember 2026");
  expect(render(15000, 0)).not.toMatch(/Naik|Turun|NaN|Infinity/);
});

it("mempertahankan selisih satu rupiah di luar batas bilangan aman JSON", () => {
  const html = render("9007199254740993", "9007199254740992");
  expect(html).toContain("Rp 9.007.199.254.740.993");
  expect(html).toContain("Naik Rp 1 ");
  expect(html).toContain('role="img"');
});

it("memisahkan skeleton dari bulan kosong dan menyembunyikan penyesuaian yang tidak ada", () => {
  const loading = renderToStaticMarkup(<Monthly />);
  expect(loading).toContain("Memuat laporan bulanan");
  expect(loading).not.toContain("Rp ");
  const html = renderToStaticMarkup(<Monthly data={{ summary: empty, today }} />);
  expect(html).toContain("Belum ada transaksi pada Januari 2027");
  expect(html).not.toMatch(/Penyesuaian saldo|Hari paling boros|NaN/);
});
