import { expect, it } from "vitest";
import { calcTotalMoney } from "./finance";
import { calculateFunds, fundChart, fundsMatchTotal, splitFunds } from "./funds";

const allocation = { pctNeeds: 50, pctFun: 30, pctSaving: 20 };
const current = { pctNeeds: 20, pctFun: 10, pctSaving: 70 };
const profile = { ...current, openingBalance: BigInt(100), openingAllocation: allocation, carryOver: true };
const input = {
  profile, firstMonth: "2026-01", end: "2026-02-28",
  inflows: [
    { date: "2026-01-01", amount: BigInt(101), allocation },
    { date: "2026-02-01", amount: BigInt(-11), allocation },
    { date: "2026-02-02", amount: BigInt(100), allocation: current },
    { date: "2026-03-01", amount: BigInt(999), allocation },
  ],
  expenses: [{ date: "2026-02-02", type: "savings" as const, amount: BigInt(80) }],
  transfers: [{ date: "2026-01-02", from: "fun" as const, to: "needs" as const, amount: BigInt(7) }],
};
const monthly = { ...input, profile: { ...profile, carryOver: false } };

it("keeps the rupiah remainder in needs for both signs", () => {
  for (const n of [0, 1, 9, -9, 101, -101, Number.MAX_SAFE_INTEGER]) {
    const parts = splitFunds(BigInt(n), allocation);
    expect(parts.needs + parts.fun + parts.savings).toBe(BigInt(n));
  }
  expect(splitFunds(BigInt(-9), allocation)).toEqual({ needs: BigInt(-6), fun: BigInt(-2), savings: BigInt(-1) });
});

it("uses each historical split and moves money without changing the total", () => {
  const funds = calculateFunds(input);
  expect(funds.categories.needs).toMatchObject({ incoming: BigInt(122), percentage: 20 });
  expect(funds.categories.fun.remaining).toBe(BigInt(60));
  expect(funds.categories.savings.remaining).toBe(BigInt(28));
  const total = calcTotalMoney({ openingBalance: profile.openingBalance, totalIncomes: BigInt(201),
    totalExpenses: BigInt(80), totalAdjustments: BigInt(-11) });
  expect(fundsMatchTotal(funds, total)).toBe(true);
  expect(fundsMatchTotal(funds, total + BigInt(1))).toBe(false);
});

it("includes opening funds only in the first month and excludes earlier transfers", () => {
  expect(calculateFunds({ ...monthly, end: "2026-01-31" }).totalRemaining).toBe(BigInt(201));
  const funds = calculateFunds(monthly);
  expect(funds.categories.fun.remaining).toBe(BigInt(7));
  expect(funds.categories.savings.remaining).toBe(BigInt(-12));
  expect(funds.totalRemaining).toBe(BigInt(9));
  const chart = fundChart(funds);
  expect(chart[2].share).toBe(0);
  expect(chart[2].width).toBe(100);
  expect(chart[0].share + chart[1].share).toBeCloseTo(100);
});

it("handles empty months and a negative adjustment with no positive funds", () => {
  const empty = calculateFunds({ ...monthly, end: "2026-04-30" });
  expect(empty.totalRemaining).toBe(BigInt(0));
  expect(fundChart(empty).every(row => row.share === 0 && row.width === 0)).toBe(true);
  const negative = calculateFunds({ ...monthly, end: "2026-02-01" });
  expect(negative.totalRemaining).toBe(BigInt(-11));
  expect(fundChart(negative).every(row => row.share === 0)).toBe(true);
});
