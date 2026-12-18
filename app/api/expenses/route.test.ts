import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  userId: "user-a",
  nextId: 3,
  expenses: [] as Array<Record<string, unknown>>,
  categories: [] as Array<Record<string, unknown>>,
  whereParams: [] as Array<{ table: string; params: unknown[] }>,
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/deletion", () => ({ guardDeletion: async () => null }));

vi.mock("@/lib/db", () => ({
  db: {
    select: mockState.select,
    insert: mockState.insert,
    update: mockState.update,
    delete: mockState.delete,
  },
}));

vi.mock("@/lib/session", () => ({
  requireApiSession: vi.fn(async () => ({
    session: { user: { id: mockState.userId } },
    unauthorizedResponse: null,
  })),
}));

import { categories, expenses } from "@/db/schema";
import { DELETE, PATCH } from "@/app/api/expenses/[id]/route";
import { GET, POST } from "@/app/api/expenses/route";

const dialect = new PgDialect();

function selectedRows(rows: Array<Record<string, unknown>>) {
  const result = Promise.resolve(rows) as Promise<Array<Record<string, unknown>>> & {
    orderBy: () => Promise<Array<Record<string, unknown>>>;
  };
  result.orderBy = async () => rows;
  return result;
}

function ownerFrom(params: unknown[]) {
  return params.find(
    (value): value is string =>
      typeof value === "string" && value.startsWith("user-"),
  );
}

function configureDatabaseMock() {
  mockState.select.mockImplementation(() => ({
    from: (table: typeof expenses | typeof categories) => ({
      where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => {
        const params = dialect.sqlToQuery(condition).params;
        const tableName = table === expenses ? "expenses" : "categories";
        mockState.whereParams.push({ table: tableName, params });
        const ownerId = ownerFrom(params);
        const rows = table === expenses ? mockState.expenses : mockState.categories;
        const matchingRows = rows.filter((row) => {
          if (row.userId !== ownerId) return false;
          if (table === categories) {
            const categoryId = params.find((value) => typeof value === "number");
            return categoryId === undefined || row.id === categoryId;
          }
          return true;
        });
        return selectedRows(matchingRows);
      },
    }),
  }));

  mockState.insert.mockImplementation(() => ({
    values: (values: Record<string, unknown>) => ({
      returning: async () => {
        const row = {
          ...values,
          id: mockState.nextId++,
          createdAt: new Date("2026-12-15T00:00:00.000Z"),
          note: values.note ?? null,
        };
        mockState.expenses.push(row);
        return [row];
      },
    }),
  }));

  mockState.update.mockImplementation(() => ({
    set: (values: Record<string, unknown>) => ({
      where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => ({
        returning: async () => {
          const params = dialect.sqlToQuery(condition).params;
          mockState.whereParams.push({ table: "expenses", params });
          const ownerId = ownerFrom(params);
          const expenseId = params.find((value) => typeof value === "number");
          const row = mockState.expenses.find(
            (expense) => expense.id === expenseId && expense.userId === ownerId,
          );
          if (!row) return [];
          Object.assign(row, values);
          return [row];
        },
      }),
    }),
  }));

  mockState.delete.mockImplementation(() => ({
    where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => ({
      returning: async () => {
        const params = dialect.sqlToQuery(condition).params;
        mockState.whereParams.push({ table: "expenses", params });
        const ownerId = ownerFrom(params);
        const expenseId = params.find((value) => typeof value === "number");
        const index = mockState.expenses.findIndex(
          (expense) => expense.id === expenseId && expense.userId === ownerId,
        );
        if (index < 0) return [];
        const [row] = mockState.expenses.splice(index, 1);
        return [{ id: row.id }];
      },
    }),
  }));
}

function expenseRow(id: number, userId: string, amount: number) {
  return {
    id,
    userId,
    amount,
    categoryId: userId === "user-a" ? 11 : 22,
    type: userId === "user-a" ? "needs" : "fun",
    spentOn: "2026-12-15",
    note: null,
    createdAt: new Date("2026-12-15T00:00:00.000Z"),
  };
}

function idContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("expense API user isolation", () => {
  beforeEach(() => {
    mockState.userId = "user-a";
    mockState.nextId = 3;
    mockState.expenses = [expenseRow(1, "user-a", 10_000), expenseRow(2, "user-b", 25_000)];
    mockState.categories = [
      { id: 11, userId: "user-a", defaultType: "needs" },
      { id: 22, userId: "user-b", defaultType: "fun" },
    ];
    mockState.whereParams = [];
    configureDatabaseMock();
  });

  it("lists only the active user's expenses", async () => {
    const response = await GET(new Request("http://localhost/api/expenses"));

    expect(response.status).toBe(200);
    expect((await response.json()).expenses.map((row: { id: number }) => row.id)).toEqual([1]);
    expect(mockState.whereParams[0].params).toContain("user-a");
  });

  it("does not let one user update another user's expense", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/expenses/2", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 1 }),
      }),
      idContext("2"),
    );

    expect(response.status).toBe(404);
    expect(mockState.expenses.find((row) => row.id === 2)?.amount).toBe(25_000);
    expect(mockState.whereParams[0].params).toContain("user-a");
  });

  it("does not let one user delete another user's expense", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/expenses/2", { method: "DELETE" }),
      idContext("2"),
    );

    expect(response.status).toBe(404);
    expect(mockState.expenses.some((row) => row.id === 2)).toBe(true);
    expect(mockState.whereParams[0].params).toContain("user-a");
  });

  it("rejects a category owned by another user and defaults type from its category", async () => {
    const foreignCategoryResponse = await POST(
      new Request("http://localhost/api/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: 5_000,
          categoryId: 22,
          spentOn: "2026-12-15",
        }),
      }),
    );
    expect(foreignCategoryResponse.status).toBe(400);

    const ownCategoryResponse = await POST(
      new Request("http://localhost/api/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: 5_000,
          categoryId: 11,
          spentOn: "2026-12-15",
        }),
      }),
    );

    expect(ownCategoryResponse.status).toBe(201);
    const { expense } = await ownCategoryResponse.json();
    expect(expense.userId).toBe("user-a");
    expect(expense.type).toBe("needs");
  });

  it("rejects invalid payloads and client-supplied user IDs", async () => {
    const response = await POST(
      new Request("http://localhost/api/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: 1.5,
          categoryId: 11,
          spentOn: "2026-12-15",
          userId: "user-b",
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(mockState.expenses).toHaveLength(2);
  });
});
