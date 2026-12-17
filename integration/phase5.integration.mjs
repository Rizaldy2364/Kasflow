import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { user, session, settings, categories, expenses, incomes, balanceAdjustments } from "@/db/schema";
import * as expense from "@/app/api/expenses/route";
import * as expenseItem from "@/app/api/expenses/[id]/route";
import * as income from "@/app/api/incomes/route";
import * as incomeItem from "@/app/api/incomes/[id]/route";
import * as category from "@/app/api/categories/route";
import * as categoryItem from "@/app/api/categories/[id]/route";
import * as adjustmentItem from "@/app/api/balance/adjust/[id]/route";
import * as balance from "@/app/api/balance/adjust/route";
import * as history from "@/app/api/history/route";
import * as month from "@/app/api/summary/month/route";
import * as year from "@/app/api/summary/year/route";
import * as preferences from "@/app/api/settings/route";
import * as health from "@/app/api/health/route";
import * as email from "@/app/api/email/test/route";

vi.hoisted(async () => {
  const { configureTestDatabase } = await import("./database.mjs");
  configureTestDatabase();
});

// Only replace Next's request context. Better Auth checks real signed session cookies.
let headers = new Headers();
vi.mock("next/headers", () => ({ headers: async () => headers }));

const routes = {
  expenses: expense, "expenses/:id": expenseItem,
  incomes: income, "incomes/:id": incomeItem,
  categories: category, "categories/:id": categoryItem,
  "balance/adjust/:id": adjustmentItem, "balance/adjust": balance, "summary/month": month, "summary/year": year,
  history, settings: preferences, health, "email/test": email,
};

async function call(method, path, data, status = 200) {
  const url = new URL("/api/" + path, "http://localhost:3000");
  const route = url.pathname.slice(5).replace(/\/\d+$/, "/:id");
  const id = url.pathname.split("/").at(-1);
  const request = new Request(url, { method, headers, body: JSON.stringify(data) });
  const response = await routes[route][method](request, { params: Promise.resolve({ id }) });
  expect(response.status, method + " " + path).toBe(status);
  return response.json();
}

const accounts = ["A", "B"].map((name) => {
  const id = crypto.randomUUID();
  return { id, name, email: id + "@example.invalid", emailVerified: true };
});
const [a, b] = accounts;
const ids = accounts.map((row) => row.id);
const tables = [session, settings, categories, expenses, incomes, balanceAdjustments];
const options = {
  openingBalance: 1000, carryOver: true, pctNeeds: 50, pctFun: 30, pctSaving: 20,
  timezone: "Asia/Jakarta",
};

beforeAll(async () => {
  await db.insert(user).values(accounts);
  const { test } = await betterAuth({ ...auth.options, plugins: [testUtils()] }).$context;
  for (const person of accounts) {
    person.headers = await test.getAuthHeaders({ userId: person.id });
    person.options = person === a ? options : {
      ...options, timezone: "Asia/Makassar", openingBalance: 2000, carryOver: false,
    };
    await db.insert(settings).values({ userId: person.id, ...person.options });
    headers = person.headers;
    const result = await call("POST", "categories", { name: person.name, defaultType: "needs" }, 201);
    person.categoryId = result.category.id;
    // The same instants fall on different local dates in the two zones.
    const local = new Intl.DateTimeFormat("en-CA", { timeZone: person.options.timezone });
    const instants = [
      "2023-12-31T16:30Z", "2024-01-31T16:30Z", "2024-01-15T00:00Z", "2024-12-31T16:30Z",
    ];
    person.expenses = [];
    for (const [i, instant] of instants.entries()) {
      const { expense } = await call("POST", "expenses", {
        amount: (i + 1) * (person === a ? 10 : 100),
        spentOn: local.format(new Date(instant)), categoryId: person.categoryId,
        type: i === 2 ? "fun" : "needs",
      }, 201);
      person.expenses.push(expense);
    }
    const { income } = await call("POST", "incomes", {
      amount: person === a ? 500 : 800, source: "salary", receivedOn: "2024-01-01",
    }, 201);
    person.income = income;
  }
});

afterAll(async () => {
  vi.useRealTimers();
  headers = new Headers();
  // Both UUID and email must match. FK cascades remove only this run's rows.
  for (const person of accounts) {
    await db.delete(user).where(and(eq(user.id, person.id), eq(user.email, person.email)));
  }
  expect(await db.select({ id: user.id }).from(user).where(inArray(user.id, ids))).toHaveLength(0);
  for (const table of tables) {
    expect(await db.select({ id: table.userId }).from(table).where(inArray(table.userId, ids))).toHaveLength(0);
  }
});

it("rejects anonymous requests on every non-auth handler", async () => {
  headers = new Headers();
  for (const [path, handlers] of Object.entries(routes)) {
    for (const method of Object.keys(handlers)) {
      await call(method, path.replace(":id", "1"), undefined, 401);
    }
  }
  headers = a.headers;
  expect(await call("GET", "health")).toEqual({ ok: true, database: true });
});

async function snapshotB() {
  return db.batch([settings, categories, expenses, incomes, balanceAdjustments].map((table) =>
    db.select().from(table).where(eq(table.userId, b.id)).orderBy(table.id ?? table.userId),
  ));
}

it("isolates lists, writes, category references and settings by verified session", async () => {
  headers = a.headers;
  const before = await snapshotB();
  for (const [path, own, foreign] of [
    ["expenses", a.expenses, b.expenses[0]],
    ["incomes", [a.income], b.income],
    ["categories", [{ id: a.categoryId }], { id: b.categoryId }],
  ]) {
    const list = (await call("GET", path))[path];
    expect(list.map((r) => r.id).sort()).toEqual(own.map((r) => r.id).sort());
    expect(list.every((r) => r.userId === a.id)).toBe(true);
    await call("GET", path + "?user_id=" + b.id, undefined, 400);
    const target = path + "/" + foreign.id;
    if (path === "categories") {
      await call("PATCH", target, { name: "changed" }, 404);
      await call("PATCH", target, { isArchived: true }, 404);
      expect(categoryItem).not.toHaveProperty("DELETE");
    } else {
      await call("PATCH", target, { amount: 999 }, 404);
      await call("DELETE", target, undefined, 404);
    }
  }
  const payload = { amount: 1, spentOn: "2024-01-01", categoryId: b.categoryId };
  await call("POST", "expenses", payload, 400);
  await call("PATCH", "expenses/" + a.expenses[0].id, { categoryId: b.categoryId }, 400);
  await call("POST", "expenses", { ...payload, categoryId: a.categoryId, userId: b.id }, 400);
  await call("POST", "incomes", {
    amount: 1, receivedOn: "2024-01-01", source: "other", userId: b.id,
  }, 400);
  await call("POST", "categories", { name: "invalid", userId: b.id }, 400);
  await call("POST", "balance/adjust", { actual_total: 7, user_id: b.id }, 400);
  await call("GET", "settings?user_id=" + b.id, undefined, 400);
  await call("PUT", "settings", { ...options, userId: b.id }, 400);
  await call("PUT", "settings", { ...options, pctFun: 31 }, 400);
  expect((await call("GET", "settings")).settings).toEqual(options);
  const changed = { ...options, timezone: "Asia/Jayapura" };
  expect((await call("PUT", "settings", changed)).settings).toEqual(changed);
  expect((await call("GET", "settings")).settings).toEqual(changed);
  expect(await snapshotB()).toEqual(before);
  await call("PUT", "settings", options);
  const rows = (await call("GET", "expenses")).expenses;
  expect(rows.map((r) => r.spentOn).sort()).toEqual(["2023-12-31","2024-01-15","2024-01-31","2024-12-31"]);
  expect(rows.every((r) => r.categoryId === a.categoryId)).toBe(true);
});

it.each([
  // Jakarta carries 1000 - 10 from December, then receives 500 and spends 50.
  [a, 1400, 1440, 500, 50, 20, 30, 90, [50,0,0,0,0,0,0,0,0,0,0,40]],
  [b, 1800, 400, 800, 400, 100, 300, 600, [400,200,0,0,0,0,0,0,0,0,0,0]],
])("matches manual local month and year totals for account %#", async (
  person, totalMoney, monthBalance, totalIncomes, totalExpenses, needsTotal, funTotal, annual, months,
) => {
  headers = person.headers;
  const category = { categoryId: person.categoryId, name: person.name };
  const { transactions } = await call("GET", "history?period=week&date=2024-01-01");
  expect(transactions.every(row => row.date >= "2024-01-01" && row.date <= "2024-01-07")).toBe(true);
  expect(transactions.filter(row => row.kind === "income")).toHaveLength(1);
  await call("GET", "history?period=week&userId=" + b.id, undefined, 400);
  const january = await call("GET", "summary/month?ym=2024-01");
  expect(january).toMatchObject({
    totalMoney, monthBalance, totalIncomes, totalExpenses,
    byType: { needsTotal, funTotal },
    byCategory: [{ ...category, amount: totalExpenses }],
    mostExpensiveWeekday: { day: "Senin", amount: person === a ? 30 : 400 },
  });
  expect(january.byDay.filter((d) => d.amount)).toEqual(person === a
    ? [{ date: "2024-01-15", amount: 30 }, { date: "2024-01-31", amount: 20 }]
    : [{ date: "2024-01-01", amount: 100 }, { date: "2024-01-15", amount: 300 }]);
  expect(january.recentTransactions.map((r) => r.amount).sort((x,y) => x-y))
    .toEqual(person === a ? [20,30,500] : [100,300,800]);
  const result = await call("GET", "summary/year?y=2024");
  expect(result.totalExpenses).toBe(annual);
  expect(result.months.map((m) => m.amount)).toEqual(months);
  expect(result.months.reduce((sum, m) => sum + m.amount, 0)).toBe(annual);
  expect(result.largestCategory).toEqual({ ...category, amount: annual });
  expect(result.mostExpensiveMonth.ym).toBe("2024-01");
  expect(result.cheapestMonth.ym).toBe(person === a ? "2024-02" : "2024-03");
  await call("GET", "summary/month?ym=2024-01&user_id=" + b.id, undefined, 400);
  await call("GET", "summary/year?y=2024&userId=" + b.id, undefined, 400);
});

it("ranks January only where the local new year has begun", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date("2023-12-31T16:30:00Z"));
    headers = a.headers;
    expect((await call("GET", "summary/year?y=2024")).cheapestMonth).toBeNull();
    headers = b.headers;
    expect((await call("GET", "summary/year?y=2024")).cheapestMonth)
      .toEqual({ ym: "2024-01", amount: 400 });
  } finally {
    vi.useRealTimers();
  }
});

it("allows own edits and deletes, archives a used category without losing history", async () => {
  headers = a.headers;
  const before = await snapshotB();
  const { category } = await call("POST", "categories", { name: "Extra" }, 201);
  const path = "categories/" + category.id;
  await call("PATCH", path, { name: "Renamed" });
  const { expense } = await call("POST", "expenses", {
    categoryId: category.id, amount: 20, spentOn: "2024-02-01",
  }, 201);
  const { income } = await call("POST", "incomes", {
    amount: 20, receivedOn: "2024-02-01", source: "bonus",
  }, 201);
  await call("PATCH", path, { isArchived: true });
  expect((await call("GET", "categories")).categories.map((c) => c.id)).not.toContain(category.id);
  expect((await call("GET", "summary/month?ym=2024-02")).byCategory)
    .toEqual([{ categoryId: category.id, name: "Renamed", amount: 20 }]);
  for (const [kind, row] of [["expenses", expense], ["incomes", income]]) {
    const target = kind + "/" + row.id;
    await call("PATCH", target, { amount: 30 });
    const list = () => call("GET", kind + "?from=2024-02-01&to=2024-02-01");
    expect((await list())[kind]).toMatchObject([{ id: row.id, amount: 30 }]);
    await call("DELETE", target);
    expect((await list())[kind]).toHaveLength(0);
  }
  expect(await snapshotB()).toEqual(before);
});

it("serializes two distinct adjustments and leaves the other account intact", async () => {
  headers = b.headers;
  await call("POST", "balance/adjust", { actual_total: 7777 });
  const before = await snapshotB();
  headers = a.headers;
  const original = (await call("GET", "summary/month?ym=2024-01")).totalMoney;
  expect(original).toBe(1400);
  const results = await Promise.allSettled([1234, 2345].map((actual_total) =>
    call("POST", "balance/adjust", { actual_total })));
  for (const result of results) if (result.status === "rejected") throw result.reason;
  const rows = await db.select().from(balanceAdjustments)
    .where(eq(balanceAdjustments.userId, a.id)).orderBy(balanceAdjustments.id);
  expect(rows).toHaveLength(2);
  const [first, last] = rows;
  expect(rows.map((r) => r.actualTotal).sort()).toEqual([1234, 2345]);
  expect(first.appTotal).toBe(original);
  expect(last.appTotal).toBe(first.actualTotal);
  expect(original + first.delta + last.delta).toBe(last.actualTotal);
  expect((await call("GET", "summary/month?ym=2024-01")).totalMoney).toBe(last.actualTotal);
  expect(await snapshotB()).toEqual(before);
  headers = b.headers;
  expect((await call("GET", "summary/month?ym=2024-01")).totalMoney).toBe(7777);
});

it("recalculates totals and carry after editing and deleting an owned adjustment", async () => {
  headers = a.headers;
  const january = () => call("GET", "summary/month?ym=2024-01");
  const before = await january();
  const { adjustment } = await call("POST", "balance/adjust", { actual_total: before.totalMoney + 100 });
  const path = "balance/adjust/" + adjustment.id;
  headers = b.headers;
  await call("PATCH", path, { delta: 99 }, 404);
  await call("DELETE", path, undefined, 404);
  headers = a.headers;
  for (const body of [{}, { delta: 0 }, { delta: 1.5 }, { adjustedOn: "2024-02-31" }, { userId: b.id }]) {
    await call("PATCH", path, body, 400);
  }
  async function check(delta) {
    const month = await january();
    expect(month.totalMoney).toBe(before.totalMoney + delta);
    expect(month.totalAdjustments).toBe(before.totalAdjustments + delta);
    expect(month.monthBalance).toBe(month.monthOpeningBalance + month.totalIncomes - month.totalExpenses + month.totalAdjustments);
    expect((await call("GET", "summary/month?ym=2024-02")).monthOpeningBalance).toBe(month.monthBalance);
  }
  for (const delta of [-50, 75]) {
    await call("PATCH", path, { delta, adjustedOn: "2024-01-31" });
    await check(delta);
  }
  await call("DELETE", path);
  await check(0);
});
