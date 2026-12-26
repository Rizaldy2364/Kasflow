import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { dailyPath, nearestDay } from "./daily-curve";
import { greeting } from "@/lib/format";
import { Dashboard, type MonthSummary } from "./dashboard";

const today = "2026-12-16";
const amounts = [45,30,60,40,25,75,35,55,30,80,45,150,50,35,45,60];
const summary = {
  ym: "2026-12",
  totalMoney: 1050000,
  monthBalance: 640000, monthOpeningBalance: 0, totalAdjustments: 0, adjustments: [],
  totalIncomes: 1500000,
  totalExpenses: 860000,
  byCategory: [], byType: { needsPct: 62, funPct: 38, needsTotal: 533200, funTotal: 326800 },
  byDay: Array.from({ length: 31 }, (_, i) => ({
    date: "2026-12-" + String(i + 1).padStart(2, "0"), amount: (amounts[i] ?? 0) * 1000,
  })),
  mostExpensiveWeekday: { day: "Sabtu", amount: 210000 },
  recentTransactions: [
    { id: 1, date: today, kind: "expense", categoryId: 1, type: "needs", name: "Makan", note: "Makan siang", amount: 60000 },
    { id: 2, date: "2026-12-15", kind: "expense", categoryId: 1, type: "needs", name: "Transport", note: null, amount: 15000 },
    { id: 1, date: "2026-12-14", kind: "income", source: "allowance", note: null, amount: 500000 },
    { id: 3, date: "2026-12-12", kind: "expense", categoryId: 1, type: "fun", name: "Hiburan", note: "Bioskop", amount: 75000 },
    { id: 4, date: "2026-12-11", kind: "expense", categoryId: 1, type: "fun", name: "Hiburan", note: "Kopi", amount: 28000 },
  ],
} satisfies MonthSummary;

const empty = {
  ...summary, totalMoney: 0, monthBalance: 0, totalIncomes: 0, totalExpenses: 0,
  byType: { needsPct: 0, funPct: 0, needsTotal: 0, funTotal: 0 }, byDay: summary.byDay.map(day => ({ ...day, amount: 0 })),
  mostExpensiveWeekday: null, recentTransactions: [],
};

function render(data: MonthSummary) {
  return renderToStaticMarkup(<Dashboard summary={data} today={today} />);
}

it("menampilkan saldo, puncak harian dan lima transaksi dari ringkasan", () => {
  const html = render(summary);
  for (const value of ["Desember 2026", "Rp 1.050.000", "Rp 640.000", "+1.500.000", "−860.000",
    "62%", "38%", "150rb", "Rp 150.000 pada 12 Des 2026", "Makan siang", "Transport", "Uang jajan",
    "Bioskop", "Kopi", "Hiburan · Sabtu", "Pemasukan · Senin", "−60.000", "+500.000"]) {
    expect(html).toContain(value);
  }
  expect(html.match(/<li /g)).toHaveLength(5);
  expect(html).toContain('role="img"');
});

it("menampilkan kurva putus-putus tanpa puncak dan ajakan pertama", () => {
  const html = render(empty);
  expect(html.match(/Rp 0/g)).toHaveLength(5);
  expect(html).toContain('d="M1 32H349"');
  expect(html).toContain("transaksi pertama");
  expect(html).not.toMatch(/Paling boros|NaN|Infinity|<li /);
  expect(html).toContain('stroke-dasharray="4 6"');
  expect(html).toContain('href="/catat"');
});

it("mempertahankan rupiah yang melebihi batas angka aman JSON", () => {
  const html = render({ ...summary, totalMoney: "9007199254740993" });
  expect(html).toContain("Rp 9.007.199.254.740.993");
});

it("shows an adjustment and links to its month even when adjustments cancel out", () => {
  const row = { id: 1, date: today, appTotal: 900000, actualTotal: 600000, delta: -300000 };
  const html = render({ ...summary, adjustments: [row], totalAdjustments: row.delta,
    recentTransactions: [{ ...row, kind: "adjustment", amount: row.delta }] });
  expect(html).toContain("Penyesuaian saldo");
  expect(html.match(/<li .*?<\/li>/)?.[0]).not.toContain("<button");
  expect(html).not.toContain("dari Rp");
  expect(html).toContain("/riwayat?ym=2026-12&amp;jenis=adjustment");
  expect(html).toContain("16 Des");
  expect(render({ ...summary, adjustments: [row, { ...row, id: 2, delta: 300000 }] })).toContain("2 kali");
  expect(render(summary)).not.toContain("Penyesuaian");
});

it("uses the local hour for all greeting boundaries", () => {
  for (const [hour, word] of [[0, "malam"], [3, "malam"], [4, "pagi"], [10, "pagi"],
    [11, "siang"], [14, "siang"], [15, "sore"], [17, "sore"], [18, "malam"], [23, "malam"]] as const) {
    expect(greeting("Asia/Jakarta", new Date(Date.UTC(2026, 11, 1, hour - 7)))).toBe("Selamat " + word + ",");
  }
  const now = new Date("2026-12-01T03:30:00Z");
  expect(greeting("Asia/Makassar", now)).toBe("Selamat siang,");
  expect(greeting("America/New_York", now)).toBe("Selamat malam,");
});

it("keeps ten recent entries, including adjustments, in one scrollable list", () => {
  const items = Array.from({ length: 14 }, (_, i) => ({ ...summary.recentTransactions[0], id: i, note: "Entri " + i }));
  const html = render({ ...summary, recentTransactions: items });
  expect(html.match(/<li /g)).toHaveLength(10);
  expect(html).not.toContain("Entri 10");
  expect(html).toContain('href="/riwayat"');
});

it("handles empty, single, flat and full-month daily series without inventing peaks", () => {
  expect(dailyPath([]).line).toBe("");
  expect(dailyPath([30]).line).toBe("M0 44 H350");
  expect(dailyPath([20, 20, 20]).points.map(p => p.y)).toEqual([44, 44, 44]);
  const days = Array.from({ length: 31 }, (_, i) => i % 2 ? 0 : 100);
  const { points, line } = dailyPath(days);
  expect(points).toHaveLength(31);
  expect(points.map(p => p.y)).toEqual(days.map(n => n ? 44 : 142));
  expect(line).not.toMatch(/NaN|Infinity/);
  expect(nearestDay(200, 320, 1)).toBe(0);
  expect(nearestDay(-1, 320, 31)).toBe(0);
  expect(nearestDay(330, 320, 31)).toBe(30);
  for (let i = 0; i < 31; i++) expect(nearestDay(i * 10 + 4, 300, 31)).toBe(i);
});
