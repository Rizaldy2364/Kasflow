import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { calcTotalMoney } from "@/lib/finance";
import { POST } from "./route";

let database;
vi.mock("@/lib/session", () => ({
  requireApiSession: async () => ({ session: { user: { id: "A" } } }),
}));

vi.mock("@/lib/db", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy");
  const tx = drizzle(async (sql, params) => {
    // SQLite lacks row locks and per-column DEFAULT in VALUES.
    const query = sql.replace(/\$\d+/g, "?").replace(" for update", "")
      .replace("values (default,", "values (null,")
      .replace(", default) returning", ", CURRENT_TIMESTAMP) returning");
    return { rows: database.prepare(query).all(...params).map(Object.values) };
  });
  return { withTransaction: (run) => run(tx) };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T16:30:00Z"));
  database = new DatabaseSync(":memory:");
  database.exec(`
    CREATE TABLE settings (user_id TEXT, timezone TEXT, opening_balance INTEGER);
    CREATE TABLE incomes (user_id TEXT, amount INTEGER);
    CREATE TABLE expenses (user_id TEXT, amount INTEGER);
    CREATE TABLE balance_adjustments (id INTEGER PRIMARY KEY, user_id TEXT,
      adjusted_on TEXT, app_total INTEGER, actual_total INTEGER, delta INTEGER, created_at TEXT);
    INSERT INTO settings VALUES ('B','UTC',99), ('A','Asia/Jayapura',0);
    INSERT INTO incomes VALUES ('B',100);
    INSERT INTO expenses VALUES ('B',50);
    INSERT INTO balance_adjustments VALUES (1,'B','2026-12-14',149,150,1,CURRENT_TIMESTAMP);
  `);
});

afterEach(() => {
  database.close();
  vi.useRealTimers();
});

function adjust(actual_total, extra = {}) {
  return POST(new Request("http://localhost/api/balance/adjust", {
    method: "POST", body: JSON.stringify({ actual_total, ...extra }),
  }));
}

it.each([0, 75000])("adjusts an empty account to %i on the local date", async (target) => {
  expect((await adjust(target)).status).toBe(200);
  expect(database.prepare("SELECT * FROM balance_adjustments WHERE user_id='A'").get())
    .toMatchObject({ adjusted_on: "2026-12-16", app_total: 0, actual_total: target, delta: target });
});

it.each([0, 80000, 115000, 160000])("restores the requested total %i without affecting B", async (target) => {
  database.exec(`
    UPDATE settings SET opening_balance=40000 WHERE user_id='A';
    INSERT INTO incomes VALUES ('A',100000);
    INSERT INTO expenses VALUES ('A',20000);
    INSERT INTO balance_adjustments VALUES (2,'A','2026-12-14',120000,115000,-5000,CURRENT_TIMESTAMP);
  `);
  const other = database.prepare("SELECT * FROM balance_adjustments WHERE user_id='B'");
  const before = other.all();
  const response = await adjust(target);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ adjustment: { userId: "A", appTotal: 115000, actualTotal: target } });
  await adjust(target);
  const totals = database.prepare("SELECT sum(delta) AS total, count(*) AS n FROM balance_adjustments WHERE user_id='A'").get();
  expect(totals.n).toBe(2);
  expect(calcTotalMoney({ openingBalance: 40000, totalIncomes: 100000,
    totalExpenses: 20000, totalAdjustments: totals.total })).toBe(target);
  expect(other.all()).toEqual(before);
});

it("rejects fractional amounts, unsafe numbers and forged owners", async () => {
  for (const amount of [1.5, 2 ** 53, "100"]) {
    expect((await adjust(amount)).status).toBe(400);
  }
  expect((await adjust(1, { user_id: "B" })).status).toBe(400);
  expect(database.prepare("SELECT * FROM balance_adjustments").all()).toHaveLength(1);
});
