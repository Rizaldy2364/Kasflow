import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { calcBudgetComparison } from "@/lib/finance";
import { BudgetTips } from "./budget-tips";

const targets = { needs: 50, fun: 30, saving: 20 };
function compare(needsTotal: number, funTotal: number, monthIncomes = 1000) {
  return calcBudgetComparison({ monthIncomes, byType: { needsTotal, funTotal }, targets });
}

it("memberi satu pesan positif saat pengeluaran di bawah atau tepat pada target", () => {
  for (const result of [compare(400, 200), compare(500, 300), compare(0, 0)]) {
    expect(result.tips).toHaveLength(1);
    expect(result.tips[0]).toContain("sesuai target");
    expect(result.rows.every(row => row.tone === "good")).toBe(true);
  }
});

it("mengurutkan kekurangan tabungan dan kelebihan belanja berdasarkan selisih", () => {
  const result = compare(540, 480);
  expect(result.priorities.map(row => row.key)).toEqual(["saving", "fun", "needs"]);
  expect(result.tips).toHaveLength(3);
  expect(result.rows[2]).toMatchObject({ actual: BigInt(-20), pct: -2, tone: "neutral" });
  expect(compare(300, 380).tips).toHaveLength(1);
  expect(compare(300, 380).tips[0]).toContain("hiburan bulan ini 38%");
  expect(compare(300, 380).rows[1].tone).toBe("warning");
});

it("tetap melihat kelebihan satu rupiah pada nominal bigint", () => {
  const income = BigInt("100000000000000000");
  const result = calcBudgetComparison({ targets, monthIncomes: income,
    byType: { needsTotal: income / BigInt(2) + BigInt(1), funTotal: 0 } });
  expect(result.overNeeds).toBe(true);
  expect(result.rows[0].percent).toBe(">50%");
});

function render(totalIncomes: number, totalAdjustments: number, funTotal = 380) {
  const summary = { targets, ym: "2026-12", totalMoney: totalIncomes + totalAdjustments - funTotal,
    totalAdjustments, monthBalance: 0, monthOpeningBalance: 0, adjustments: [], totalIncomes,
    totalExpenses: funTotal, byType: { needsTotal: 0, funTotal, needsPct: 0, funPct: funTotal ? 100 : 0 },
    byDay: [], byCategory: [], recentTransactions: [], mostExpensiveWeekday: null };
  return renderToStaticMarkup(<BudgetTips detailed summary={summary} />);
}

it("mengajak mencatat pemasukan saat kosong atau hanya ada pengeluaran", () => {
  for (const html of [render(0, 0, 0), render(0, 0)]) {
    expect(html).toContain("Catat pemasukan");
    expect(html).not.toMatch(/%|NaN|Infinity/);
  }
});

it("penyesuaian tidak mengubah realisasi dan tips", () => {
  expect(render(1000, -500)).toBe(render(1000, 900));
  expect(render(1000, 900)).toContain("Realisasi 62% · Rp 620");
  expect(render(1000, 900)).toContain("Target 30% · Rp 300");
});
