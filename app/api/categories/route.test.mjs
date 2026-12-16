import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./route";
import * as item from "./[id]/route";
import { POST as addExpense } from "../expenses/route";

let database;

vi.mock("@/lib/session", () => ({
  requireApiSession: async () => ({
    session: { user: { id: "A" } },
    unauthorizedResponse: null,
  }),
}));

vi.mock("@/lib/db", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy");
  return {
    db: drizzle(async (sql, params) => {
      // SQLite uses NULL for generated IDs and integers for booleans.
      const query = sql.replace(/\$\d+/g, "?")
        .replace("values (default,", "values (null,")
        .replace(", default) returning", ", 0) returning");
      const rows = database.prepare(query).all(
        ...params.map((p) => typeof p === "boolean" ? Number(p) : p),
      );
      return { rows: rows.map((row) => Object.values(row)) };
    }),
  };
});

beforeEach(() => {
  database = new DatabaseSync(":memory:");
  database.exec(`
    CREATE TABLE categories (id INTEGER PRIMARY KEY, user_id TEXT, name TEXT,
      default_type TEXT, icon TEXT, is_archived INTEGER);
    CREATE TABLE expenses (id INTEGER PRIMARY KEY, category_id INTEGER REFERENCES categories(id));
    INSERT INTO categories VALUES (1,'A','Makan','needs','tag',0), (2,'B','Film','fun','film',0);
    INSERT INTO expenses VALUES (1,1);
  `);
});

afterEach(() => database.close());

const url = "http://localhost/api/categories";
function patch(id, body) {
  return item.PATCH(new Request(url + "/" + id, { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) });
}

it("archives a used category and preserves its transaction", async () => {
  expect(item).not.toHaveProperty("DELETE");
  expect((await patch("1", { isArchived: true })).status).toBe(200);
  expect(database.prepare(`
    SELECT name, is_archived FROM categories JOIN expenses ON categories.id = expenses.category_id
  `).get()).toMatchObject({ name: "Makan", is_archived: 1 });
  expect(await (await GET(new Request(url))).json()).toEqual({ categories: [] });
  const response = await addExpense(new Request("http://localhost/api/expenses", {
    method: "POST",
    body: JSON.stringify({ categoryId: 1, amount: 1000, spentOn: "2026-12-16" }),
  }));
  expect(response.status).toBe(400);
});

it("lists and modifies only the session owner's categories", async () => {
  const { categories } = await (await GET(new Request(url))).json();
  expect(categories.map((row) => row.id)).toEqual([1]);
  expect((await patch("2", { isArchived: true })).status).toBe(404);
  expect((await patch("2", { name: "Ganti" })).status).toBe(404);
  expect(database.prepare("SELECT * FROM categories WHERE id = 2").get())
    .toMatchObject({ name: "Film", is_archived: 0 });
});

it("creates and edits a category and rejects invalid input", async () => {
  const data = { name: "Buku", defaultType: "needs", icon: "book" };
  const post = (body) => POST(new Request(url, { method: "POST", body: JSON.stringify(body) }));
  expect((await post({ ...data, userId: "B" })).status).toBe(400);
  expect((await post(data)).status).toBe(201);
  expect((await patch("3", { name: " " })).status).toBe(400);
  expect((await patch("3", { user_id: "B" })).status).toBe(400);
  const response = await patch("3", { defaultType: "fun" });
  expect(await response.json()).toMatchObject({ category: { userId: "A", defaultType: "fun", name: "Buku" } });
});
