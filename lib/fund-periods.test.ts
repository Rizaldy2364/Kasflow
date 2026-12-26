import { it, expect } from "vitest";
import { fundPeriods, transferPreview } from "./fund-periods";
import type { FundInput } from "./funds";

const allocation = { pctNeeds: 50, pctFun: 30, pctSaving: 20 };
const input: FundInput = {
  profile: { ...allocation, openingAllocation: allocation, openingBalance: BigInt(100), carryOver: false },
  firstMonth: "2026-01", end: "2026-03-15",
  inflows: [{ date: "2026-03-01", allocation, amount: BigInt(200) },
    { date: "2026-03-16", allocation, amount: BigInt(500) }],
  expenses: [{ date: "2026-03-04", type: "fun", amount: BigInt(25) }],
  transfers: [],
};

it("groups categories newest first and cuts off at the requested day", () => {
  const { combined, months } = fundPeriods(input);
  expect(months.map(row => [row.ym, row.funds.totalRemaining])).toEqual([
    ["2026-03", BigInt(175)], ["2026-01", BigInt(100)],
  ]);
  const { needs, fun, savings } = months[0].funds.categories;
  expect([needs.remaining, fun.remaining, savings.remaining]).toEqual([100, 35, 40].map(BigInt));
  expect(combined.totalRemaining).toBe(BigInt(275));
  expect(fundPeriods({ ...input, end: "2025-12-31" }).months).toEqual([]);
});

it("permits the exact available amount, rejects zero, excess, same category and negative sources", () => {
  const funds = fundPeriods(input).months[0].funds;
  const move = (n: number) => transferPreview(funds, "fun", "needs", BigInt(n));
  expect(move(35)).toMatchObject({ allowed: true, sourceAfter: BigInt(0), destinationAfter: BigInt(135) });
  for (const n of [0, -1, 36]) expect(move(n).allowed).toBe(false);
  expect(transferPreview(funds, "fun", "fun", BigInt(1)).allowed).toBe(false);
  funds.categories.fun.remaining = BigInt(-1);
  expect(move(1).allowed).toBe(false);
});

it("moves funds without changing either total", () => {
  const before = fundPeriods(input);
  const after = fundPeriods({ ...input, transfers: [
    { from: "fun", to: "savings", amount: BigInt(35), date: "2026-03-15" },
  ] });
  expect(after.combined.totalRemaining).toBe(before.combined.totalRemaining);
  expect(after.months[0].funds.totalRemaining).toBe(before.months[0].funds.totalRemaining);
  expect(after.months[0].funds.categories.savings.remaining).toBe(BigInt(75));
});
