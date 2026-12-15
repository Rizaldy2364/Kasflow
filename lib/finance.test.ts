import { describe, expect, it } from "vitest";
import {
  calcBalanceDelta,
  calcBudgetComparison,
  calcMonthBalance,
  calcMonthOpeningBalance,
  calcTotalMoney,
  calcTypeRatio,
  findMostExpensiveWeekday,
} from "./finance";

describe("balance formulas", () => {
  it("calculates total money, adjustment delta, and monthly balance with/without carry_over", () => {
    const total = calcTotalMoney({
      openingBalance: 500_000,
      totalIncomes: 1_500_000,
      totalExpenses: 950_000,
      totalAdjustments: 0,
    });
    expect(total).toBe(1_050_000);

    const delta = calcBalanceDelta(total, 1_000_000);
    expect(delta).toBe(-50_000);
    expect(
      calcTotalMoney({
        openingBalance: 500_000,
        totalIncomes: 1_500_000,
        totalExpenses: 950_000,
        totalAdjustments: delta,
      }),
    ).toBe(1_000_000);

    // Month rollover with carry_over = true vs false
    const withCarry = calcMonthOpeningBalance({
      carryOver: true,
      previousEndTotal: 1_000_000,
    });
    const withoutCarry = calcMonthOpeningBalance({
      carryOver: false,
      previousEndTotal: 1_000_000,
    });
    expect(withCarry).toBe(1_000_000);
    expect(withoutCarry).toBe(0);

    expect(
      calcMonthBalance({
        openingBalance: withCarry,
        monthIncomes: 500_000,
        monthExpenses: 200_000,
        monthAdjustments: 0,
      }),
    ).toBe(1_300_000);
    expect(
      calcMonthBalance({
        openingBalance: withoutCarry,
        monthIncomes: 500_000,
        monthExpenses: 200_000,
        monthAdjustments: 0,
      }),
    ).toBe(300_000);
  });
});

describe("spending analysis and budget tips", () => {
  it("handles empty month safely", () => {
    expect(calcTypeRatio([])).toEqual({
      needsTotal: 0,
      funTotal: 0,
      total: 0,
      needsPct: 0,
      funPct: 0,
    });
    expect(findMostExpensiveWeekday([])).toBeNull();
    expect(
      calcBudgetComparison({
        monthIncomes: 0,
        expenses: [],
        targets: { needs: 50, fun: 30, saving: 20 },
      }).tips,
    ).toEqual([]);
  });

  it("computes type ratio, most expensive weekday, and over-budget tips", () => {
    const expenses = [
      { amount: 120_000, type: "needs" as const, spentOn: "2026-12-05" }, // Sabtu
      { amount: 260_000, type: "fun" as const, spentOn: "2026-12-05" }, // Sabtu
      { amount: 120_000, type: "fun" as const, spentOn: "2026-12-07" }, // Senin
    ];

    expect(calcTypeRatio(expenses)).toEqual({
      needsTotal: 120_000,
      funTotal: 380_000,
      total: 500_000,
      needsPct: 24,
      funPct: 76,
    });
    expect(findMostExpensiveWeekday(expenses)).toEqual({
      day: "Sabtu",
      amount: 380_000,
    });

    const budget = calcBudgetComparison({
      monthIncomes: 1_000_000,
      expenses,
      targets: { needs: 50, fun: 30, saving: 20 },
    });
    expect(budget.funPct).toBe(38);
    expect(budget.overFun).toBe(true);
    expect(budget.overNeeds).toBe(false);
    expect(budget.tips).toContain(
      "Pengeluaran hiburan bulan ini 38% dari pemasukan, melebihi target 30%.",
    );
  });
});
