import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { formatInput } from "@/components/entry-form";
import { settingsSchema } from "@/lib/settings";
import { BudgetFields, parseBudget, type Budget } from "./budget";

it("shows the remaining or excess percentage using the same inputs as the API", () => {
  const cases: [Budget, string, boolean][] = [
    [["50", "30", "20"], "Total 100%", true],
    [["60", "20", "20"], "Total 100%", true],
    [["49", "30", "20"], "Sisa 1%", false],
    [["51", "30", "20"], "Kelebihan 1%", false],
    [["-1", "81", "20"], "bilangan bulat", false],
    [["50.5", "29.5", "20"], "bilangan bulat", false],
    [["", "80", "20"], "bilangan bulat", false],
  ];
  for (const [values, message, valid] of cases) {
    expect(renderToStaticMarkup(<BudgetFields values={values} change={() => {}} />)).toContain(message);
    expect(settingsSchema.safeParse({
      ...parseBudget(values), openingBalance: -500, carryOver: true, timezone: "Asia/Makassar",
    }).success).toBe(valid);
  }
});

it("allows signed opening balances without accepting negative transaction amounts", () => {
  expect(formatInput("-10000", true)).toBe("-10.000");
  expect(formatInput("12,5", true)).toBeNull();
  expect(formatInput("-10000")).toBeNull();
});
