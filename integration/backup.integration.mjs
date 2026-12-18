import * as database from "@/lib/db";
import { POST } from "@/app/api/backup/restore/route";
import { GET as month } from "@/app/api/summary/month/route";
import { GET as year } from "@/app/api/summary/year/route";
import { maxBackupBytes, maxBackupRows } from "@/lib/backup";

import { it, expect, vi, beforeAll, afterAll } from "vitest";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { eq, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user, settings, expenses, incomes, categories, balanceAdjustments, profilePhotos, deletionLimits } from "@/db/schema";
import { GET } from "@/app/api/backup/route";
import { getTodayInTimezone } from "@/lib/format";

vi.hoisted(async () => (await import("./database.mjs")).configureTestDatabase());
let headers = new Headers();
vi.mock("next/headers", () => ({ headers: async () => headers }));

const people = ["A", "B"].map(name => {
  const id = crypto.randomUUID();
  return { id, name, email: id + "@example.invalid", emailVerified: true };
});
const [a, b] = people;
const url = "http://localhost:3000/api/backup";
const download = (query = "") => GET(new Request(url + query));
const owned = id => table => db.select().from(table).where(eq(table.userId, id));
const snapshot = id => db.batch([settings, categories, expenses, incomes, balanceAdjustments, profilePhotos].map(owned(id)));

beforeAll(async () => {
  const { test } = await betterAuth({ ...auth.options, plugins: [testUtils()] }).$context;
  await db.insert(user).values(people);
  for (const person of people) {
    const userId = person.id;
    person.headers = await test.getAuthHeaders({ userId });
    await db.insert(settings).values({ userId, openingBalance: -1000, carryOver: false, pctNeeds: 60, pctFun: 20, timezone: "Asia/Makassar" });
    await db.insert(profilePhotos).values({ userId, data: "private", mimeType: "image/webp", version: person.name });
    const cats = await db.insert(categories).values([false,true].map(isArchived => ({
      userId, isArchived, name: person.name + Number(isArchived), icon: "book", defaultType: "fun",
    }))).returning();
    await db.insert(expenses).values(cats.map(({ id }, i) => ({
      userId, categoryId: id, type: i ? "fun" : "needs", spentOn: "2026-12-01", amount: 1300 + i, note: person.name,
    })));
    await db.insert(incomes).values({ userId, source: "salary", amount: 50000, receivedOn: "2026-12-02" });
    await db.insert(balanceAdjustments).values({ userId, adjustedOn: "2026-12-03", appTotal: 46399, actualTotal: 44000, delta: -2399 });
  }
});
afterAll(async () => {
  await db.delete(user).where(inArray(user.id, people.map(person => person.id)));
});

it("downloads a private, versioned snapshot and records only the owner's download", async () => {
  expect((await download()).status).toBe(401);
  headers = a.headers;
  const before = await snapshot(b.id);
  expect((await download("?user_id=" + b.id)).status).toBe(400);
  const response = await download();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-disposition")).toContain("kashflow-cadangan-" + getTodayInTimezone("Asia/Makassar") + ".json");
  const body = await response.json();
  expect(body.data.categories.map(c => c.name)).toEqual(["A0","A1"]);
  expect(body.data.expenses.map(e => e.amount)).toEqual(["1300","1301"]);
  expect(body.data.incomes[0].amount).toBe("50000");
  expect(body.data.adjustments[0].delta).toBe("-2399");
  expect(body.data.settings.openingBalance).toBe("-1000");
  expect(body.app).toBe("Kashflow");
  expect(body.version).toBe(1);
  expect(/user_?id|private|session|password|email|token|photo|lastBackup/i.test(JSON.stringify(body))).toBe(false);
  expect((await owned(a.id)(settings))[0].lastBackupAt.toISOString()).toBe(body.createdAt);
  expect(await snapshot(b.id)).toEqual(before);
});

const restore = body => POST(new Request(url + "/restore", {
  method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
}));
async function resetLimits() {
  await db.delete(deletionLimits).where(eq(deletionLimits.userId, a.id));
}
const withoutIds = data => JSON.parse(JSON.stringify(data, (key, value) =>
  key === "id" || key === "categoryId" ? undefined : value));
async function summaries() {
  const m = await month(new Request("http://localhost/api/summary/month?ym=2026-12&history=1"));
  const y = await year(new Request("http://localhost/api/summary/year?y=2026"));
  expect([m.status,y.status]).toEqual([200,200]);
  return withoutIds([await m.json(),await y.json()]);
}

it("round trips every table, category link, timestamp, monthly and yearly total", async () => {
  headers = a.headers;
  await resetLimits();
  const file = await (await download()).json();
  const before = await snapshot(a.id);
  const totals = await summaries();
  const other = await snapshot(b.id);
  await db.update(settings).set({ openingBalance: 4242 }).where(eq(settings.userId,a.id));
  await db.delete(expenses).where(eq(expenses.userId,a.id));
  expect((await restore(file)).status).toBe(200);
  const after = await snapshot(a.id);
  expect(withoutIds(after)).toEqual(withoutIds(before));
  for (const i of [1,2,3,4]) expect(after[i][0].id).not.toBe(before[i][0].id);
  expect(await summaries()).toEqual(totals);
  const again = await (await download()).json();
  expect(withoutIds(again.data)).toEqual(withoutIds(file.data));
  expect(again.data.expenses.map(e => e.categoryId)).toEqual(again.data.categories.map(c => c.id));
  expect(await snapshot(b.id)).toEqual(other);
});

it("rejects malformed backups before modifying any rows and rolls back a failed transaction", async () => {
  headers = a.headers;
  await resetLimits();
  const file = await (await download()).json();
  const before = await snapshot(a.id);
  const invalid = [
    "{", "x".repeat(maxBackupBytes + 1), { ...file, version: 2 },
    { ...file, extra: true }, { ...file, data: { ...file.data, incomes: Array(maxBackupRows + 1).fill(null) } },
  ];
  for (const mutate of [
    d => d.categories.pop(), d => d.expenses[0].amount = "12.5", d => d.incomes[0].amount = "-1",
    d => d.settings.pctNeeds = 4, d => d.expenses[0].spentOn = "2026-02-29",
    d => d.adjustments[0].extra = true, d => d.categories[0].defaultType = "wrong",
  ]) {
    const copy = structuredClone(file);
    mutate(copy.data);
    invalid.push(copy);
  }
  for (const [i, body] of invalid.entries()) {
    if (i % 5 === 0) await resetLimits();
    expect((await restore(body)).status).toBe(i === 1 ? 413 : 400);
    expect(await snapshot(a.id)).toEqual(before);
  }
  const transaction = database.withTransaction;
  let reached = false;
  const spy = vi.spyOn(database, "withTransaction").mockImplementationOnce(run => transaction(async tx => {
    await run(tx);
    reached = true;
    throw new Error("simulated failure before commit");
  }));
  try {
    expect((await restore(file)).status).toBe(500);
    expect(reached).toBe(true);
    expect(await snapshot(a.id)).toEqual(before);
  } finally { spy.mockRestore(); }
});

it("imports B into A without trusting user_id or overwriting photos and backup dates", async () => {
  headers = b.headers;
  const file = await (await download()).json();
  const other = await snapshot(b.id);
  file.data.settings.user_id = b.id;
  file.data.expenses[0].user_id = b.id;
  headers = a.headers;
  await resetLimits();
  const before = await snapshot(a.id);
  expect((await restore(file)).status).toBe(200);
  const after = await snapshot(a.id);
  expect(after[1].map(c => c.name)).toEqual(["B0","B1"]);
  expect(after[5]).toEqual(before[5]);
  expect(after[0][0].lastBackupAt).toEqual(before[0][0].lastBackupAt);
  expect(await snapshot(b.id)).toEqual(other);
});

it("requires authentication and limits downloads and restores independently", async () => {
  headers = new Headers();
  expect((await restore("{}")).status).toBe(401);
  headers = a.headers;
  await resetLimits();
  for (let n=0; n<5; n++) {
    expect((await download("?invalid=1")).status).toBe(400);
    expect((await restore("{}")).status).toBe(400);
  }
  expect((await download()).status).toBe(429);
  expect((await restore("{}")).status).toBe(429);
});
