import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, PUT } from "./route";

let database;
let userId;
vi.mock("@/lib/session", () => ({
  requireApiSession: async () => userId
    ? { session: { user: { id: userId } } }
    : { unauthorizedResponse: Response.json({}, { status: 401 }) },
}));

vi.mock("@/lib/db", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy");
  const db = drizzle(async (sql, params) => {
    const stmt = database.prepare(sql.replace(/\$\d+/g, "?"));
    const rows = stmt.all(...params.map((p) => typeof p === "boolean" ? Number(p) : p));
    // PostgreSQL returns booleans where SQLite stores 0 or 1.
    return { rows: rows.map((row) => Object.entries(row).map(([key, value]) =>
      key === "carry_over" ? Boolean(value) : value)) };
  });
  return { db };
});

beforeEach(() => {
  userId = "A";
  database = new DatabaseSync(":memory:");
  database.exec(`
    CREATE TABLE settings (user_id TEXT PRIMARY KEY, opening_balance INTEGER,
      carry_over INTEGER, pct_needs INTEGER, pct_fun INTEGER, pct_saving INTEGER, timezone TEXT, last_backup_at TEXT);
    INSERT INTO settings VALUES ('B',9000,0,60,20,20,'UTC',NULL), ('A',1000,1,50,30,20,'Asia/Jakarta',NULL);
    CREATE TABLE expenses (user_id TEXT, spent_on TEXT);
    CREATE TABLE incomes (user_id TEXT, received_on TEXT);
    CREATE TABLE balance_adjustments (user_id TEXT, adjusted_on TEXT);
    INSERT INTO expenses VALUES ('A','2026-12-31');
    INSERT INTO incomes VALUES ('A','2027-01-01');
    INSERT INTO balance_adjustments VALUES ('A','2024-02-29');
  `);
});
afterEach(() => database.close());

const url = "http://localhost/api/settings";
const valid = {
  openingBalance: -500, carryOver: false, pctNeeds: 70,
  pctFun: 0, pctSaving: 30, timezone: "Asia/Jayapura",
};
const read = () => GET(new Request(url));
const save = (body, query = "") => PUT(new Request(url + query, {
  method: "PUT", body: JSON.stringify(body),
}));
const snapshot = () => database.prepare("SELECT * FROM settings ORDER BY user_id").all();

it("updates only the session owner's settings and preserves all local dates", async () => {
  const dates = () => database.prepare(`
    SELECT spent_on, received_on, adjusted_on FROM expenses
    JOIN incomes USING(user_id) JOIN balance_adjustments USING(user_id)
  `).get();
  const before = dates();
  expect(await (await read()).json()).toMatchObject({
    settings: { openingBalance: 1000, carryOver: true, timezone: "Asia/Jakarta" },
  });
  const saved = await save(valid);
  expect(saved.status).toBe(200);
  expect(await saved.json()).toEqual({ settings: valid });
  expect(await (await read()).json()).toEqual({ lastBackupAt: null, settings: valid });
  expect(dates()).toEqual(before);
  userId = "B";
  expect(await (await read()).json()).toEqual({ lastBackupAt: null, settings: {
    openingBalance: 9000, carryOver: false, pctNeeds: 60,
    pctFun: 20, pctSaving: 20, timezone: "UTC",
  } });
});

it.each([
  [{ pctNeeds: 69 }, /100%/],
  [{ pctSaving: 31 }, /100%/],
  [{ pctFun: -1, pctNeeds: 71 }, /negatif/],
  [{ pctSaving: 29.5, pctFun: 0.5 }, /bulat/],
  [{ pctNeeds: "70" }, /bulat/],
  [{ openingBalance: 0.5 }, /Saldo awal/],
  [{ openingBalance: 2 ** 53 }, /Saldo awal/],
  [{ carryOver: "false" }, /true atau false/],
  [{ timezone: "Asia/Palsu" }, /IANA/],
  [{ timezone: "+07:00" }, /IANA/],
  [{ timezone: "PST" }, /IANA/],
  [{ user_id: "B" }, /kolom/],
  [{ userId: "B" }, /kolom/],
])("rejects %j before any write", async (changes, message) => {
  const before = snapshot();
  const response = await save({ ...valid, ...changes });
  expect(response.status).toBe(400);
  expect((await response.json()).error).toMatch(message);
  expect(snapshot()).toEqual(before);
});

it("rejects invalid JSON, partial updates, owner parameters and missing sessions", async () => {
  const before = snapshot();
  expect((await PUT(new Request(url, { method: "PUT", body: "{" }))).status).toBe(400);
  expect((await save({ timezone: "UTC" })).status).toBe(400);
  expect((await GET(new Request(url + "?user_id=B"))).status).toBe(400);
  expect((await save(valid, "?userId=B")).status).toBe(400);
  userId = null;
  expect((await read()).status).toBe(401);
  expect((await save(valid)).status).toBe(401);
  expect(snapshot()).toEqual(before);
});
