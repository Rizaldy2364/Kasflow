import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  calcMonthBalance, calcMonthOpeningBalance, calcTotalMoney,
  calcTypeRatio, findMostExpensiveWeekday,
} from "@/lib/finance";
import { GET as month } from "./month/route";
import { GET as year } from "./year/route";

let database;
let userId;
vi.mock("@/lib/session", () => ({
  requireApiSession: async () => userId
    ? { session: { user: { id: userId } } }
    : { unauthorizedResponse: Response.json({}, { status: 401 }) },
}));

vi.mock("@/lib/db", async () => {
  const { drizzle } = await import("drizzle-orm/neon-http");
  const client = (sql, params) => {
    const statement = database.prepare(sql.replace(/\$\d+/g, "?"));
    statement.setReturnArrays(true);
    return { rows: statement.all(...params) };
  };
  client.transaction = async (queries) => queries;
  return { db: drizzle(client) };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2024-03-01T00:00:00Z"));
  userId = "A";
  database = new DatabaseSync(":memory:");
  database.exec(`
    CREATE TABLE settings (user_id TEXT, timezone TEXT, opening_balance INTEGER, carry_over INTEGER);
    CREATE TABLE incomes (id INTEGER PRIMARY KEY, user_id TEXT, amount INTEGER, received_on TEXT,
      source TEXT DEFAULT 'bonus', note TEXT, created_at TEXT DEFAULT '2024-02-01T00:00:00Z');
    CREATE TABLE expenses (id INTEGER PRIMARY KEY, user_id TEXT, amount INTEGER, spent_on TEXT,
      type TEXT, category_id INTEGER, note TEXT, created_at TEXT DEFAULT '2024-02-01T00:00:00Z');
    CREATE TABLE categories (id INTEGER PRIMARY KEY, user_id TEXT, name TEXT, is_archived INTEGER, icon TEXT DEFAULT 'tag');
    CREATE TABLE balance_adjustments (user_id TEXT, delta INTEGER, adjusted_on TEXT,
      id INTEGER PRIMARY KEY, app_total INTEGER DEFAULT 100, actual_total INTEGER DEFAULT 90,
      created_at TEXT DEFAULT '2024-02-01T00:00:00Z');
    INSERT INTO settings VALUES ('B','UTC',900000,0), ('A','Asia/Jayapura',1000,1);
    INSERT INTO categories(id,user_id,name,is_archived) VALUES (1,'A','Makan',0),(2,'A','Film',1),(3,'B','Privat',0);
    INSERT INTO incomes (user_id,amount,received_on) VALUES
      ('B',900000,'2024-02-29'),('A',500,'2023-12-31'),('A',400,'2024-02-29');
    INSERT INTO expenses (user_id,amount,spent_on,type,category_id) VALUES
      ('B',800000,'2024-02-29','needs',3),('A',100,'2024-01-31','needs',1),
      ('A',10,'2024-02-01','fun',2),('A',30,'2024-02-08','fun',2),
      ('A',15,'2024-02-09','needs',1),('A',25,'2024-02-09','needs',1),
      ('A',20,'2024-02-29','needs',1),('A',90,'2024-03-01','needs',1),
      ('A',75,'2025-01-01','fun',2);
    INSERT INTO balance_adjustments (user_id,delta,adjusted_on) VALUES
      ('B',50000,'2024-02-01'),('A',20,'2024-01-31'),('A',-10,'2024-02-28');
  `);
});
afterEach(() => {
  vi.useRealTimers();
  database.close();
});

const request = (path) => new Request("http://localhost/api/summary/" + path);
async function report(path) {
  const response = await (path.startsWith("month") ? month : year)(request(path));
  expect(response.status).toBe(200);
  return response.json();
}

it.each([true, false])("matches phase 3 with carryOver=%s", async (carryOver) => {
  database.prepare("UPDATE settings SET carry_over=? WHERE user_id='A'").run(Number(carryOver));
  const result = await report("month?ym=2024-02");
  const previousEndTotal = calcTotalMoney({
    openingBalance: 1000, totalIncomes: 500, totalExpenses: 100, totalAdjustments: 20,
  });
  const spending = database.prepare(`
    SELECT amount, type, spent_on AS spentOn FROM expenses
    WHERE user_id='A' AND spent_on LIKE '2024-02%'
  `).all();
  expect(result).toMatchObject({
    totalMoney: calcTotalMoney({
      openingBalance: 1000, totalIncomes: 900, totalExpenses: 365, totalAdjustments: 10,
    }),
    monthBalance: calcMonthBalance({
      openingBalance: calcMonthOpeningBalance({ carryOver, previousEndTotal }),
      monthIncomes: 400, monthExpenses: 100, monthAdjustments: -10,
    }),
    totalIncomes: 400, totalExpenses: 100,
    byType: calcTypeRatio(spending),
    mostExpensiveWeekday: findMostExpensiveWeekday(spending),
    byCategory: [{ name: "Makan", amount: 60 }, { name: "Film", amount: 40 }],
  });
  expect(result.byDay).toHaveLength(29);
  expect(result.byDay[8].amount).toBe(40);
  expect(result.recentTransactions.map((row) => row.amount)).toEqual([20, 400, -10, 25, 15, 30, 10]);
});

it.each([[], [300], [-300], [500, -300, 20], [70, -70]].map(deltas => [deltas]))(
  "reconciles the monthly balance for adjustments %j", async deltas => {
    database.exec("DELETE FROM balance_adjustments WHERE user_id='A' AND adjusted_on LIKE '2024-02%'");
    for (const delta of deltas) {
      database.prepare("INSERT INTO balance_adjustments(user_id,delta,adjusted_on) VALUES ('A',?,'2024-02-29')").run(delta);
    }
    const data = await report("month?ym=2024-02");
    expect(data.adjustments.map(row => row.delta)).toEqual([...deltas].reverse());
    expect(data.totalAdjustments).toBe(deltas.reduce((sum, d) => sum + d, 0));
    expect(data.monthOpeningBalance).toBe(1420);
    expect(data.monthBalance).toBe(data.monthOpeningBalance + data.totalIncomes - data.totalExpenses + data.totalAdjustments);
  },
);

it("includes all three kinds beyond the ten most recent entries only on request", async () => {
  for (let i = 0; i < 6; i++) {
    database.exec("INSERT INTO incomes(user_id,amount,received_on) VALUES ('A',1,'2024-02-02')");
  }
  const regular = await report("month?ym=2024-02");
  const history = await report("month?ym=2024-02&history=1");
  expect(regular.transactions).toBeUndefined();
  expect(history.transactions.slice(0, 10)).toEqual(regular.recentTransactions);
  expect(history.transactions).toHaveLength(13);
  expect(history.transactions.filter(t => t.kind === "adjustment")).toMatchObject([
    { appTotal: 100, actualTotal: 90, delta: -10, date: "2024-02-28" },
  ]);
  userId = "B";
  expect((await report("month?ym=2024-02&history=1")).transactions).toHaveLength(3);
});

it("returns twelve months and excludes future months from rankings", async () => {
  const result = await report("year?y=2024");
  expect(result.months).toHaveLength(12);
  expect(result.months.reduce((sum, m) => sum + m.amount, 0)).toBe(result.totalExpenses);
  expect(result).toMatchObject({
    totalExpenses: 290, largestCategory: { name: "Makan", amount: 250 },
    cheapestMonth: { ym: "2024-03", amount: 90 },
    mostExpensiveMonth: { ym: "2024-01", amount: 100 },
  });
});

it("uses the user's local calendar at New Year", async () => {
  vi.setSystemTime(new Date("2024-12-31T16:00:00Z"));
  expect(await report("year?y=2025")).toMatchObject({ eligibleMonths: 1, cheapestMonth: null, mostExpensiveMonth: null });
  database.exec("UPDATE settings SET timezone='Asia/Jakarta' WHERE user_id='A'");
  expect(await report("year?y=2025")).toMatchObject({ eligibleMonths: 0, cheapestMonth: null });
});

it("ranks only months since the first transaction, including inactive months", async () => {
  userId = "B";
  expect(await report("year?y=2024")).toMatchObject({
    totalAdjustments: 50000, eligibleMonths: 2,
    cheapestMonth: { ym: "2024-03", amount: 0 },
    mostExpensiveMonth: { ym: "2024-02", amount: 800000 },
  });
  database.exec("INSERT INTO incomes (user_id,amount,received_on) VALUES ('B',10,'2024-01-31')");
  expect((await report("year?y=2024")).cheapestMonth.ym).toBe("2024-01");
});

it("handles empty periods", async () => {
  expect(await report("month?ym=2023-11")).toMatchObject({
    monthBalance: 1000, totalExpenses: 0, totalIncomes: 0,
    byCategory: [], recentTransactions: [], mostExpensiveWeekday: null,
    byType: { needsPct: 0, funPct: 0 },
  });
  expect(await report("year?y=2022")).toMatchObject({
    hasTransactions: false, totalAdjustments: null, topCategories: [], totalExpenses: 0, cheapestMonth: null, mostExpensiveMonth: null, largestCategory: null,
  });
});

it("isolates both summaries and category names by session", async () => {
  const paths = ["month?ym=2024-02", "year?y=2024"];
  const before = await Promise.all(paths.map(report));
  userId = "B";
  for (const path of paths) expect((await report(path)).totalExpenses).toBe(800000);
  database.exec("UPDATE expenses SET amount=999999 WHERE user_id='B'");
  userId = "A";
  expect(await Promise.all(paths.map(report))).toEqual(before);
  database.exec("UPDATE expenses SET category_id=3 WHERE user_id='A'");
  for (const path of paths) expect(JSON.stringify(await report(path))).not.toContain("Privat");
});

it("preserves large integer totals in JSON", async () => {
  database.exec("INSERT INTO expenses (user_id,amount,spent_on,type,category_id) VALUES ('A',9007199254740993,'2022-01-01','fun',2)");
  for (const path of ["month?ym=2022-01", "year?y=2022"]) {
    expect((await report(path)).totalExpenses).toBe("9007199254740993");
  }
  expect((await report("month?ym=2022-01")).byType.funTotal).toBe("9007199254740993");
});

it("rejects missing sessions and invalid or spoofed query parameters", async () => {
  for (const path of ["month", "month?ym=2024-13", "month?ym=2024-02&user_id=B",
    "year?y=0000", "year?y=24", "year?y=2024&y=2025"]) {
    expect((await (path.startsWith("month") ? month : year)(request(path))).status).toBe(400);
  }
  userId = null;
  expect((await month(request("month?ym=2024-02"))).status).toBe(401);
  expect((await year(request("year?y=2024"))).status).toBe(401);
});
