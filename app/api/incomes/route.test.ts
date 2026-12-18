import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  userId: "user-a",
  nextId: 3,
  incomes: [] as Array<Record<string, unknown>>,
  whereParams: [] as unknown[][],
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

import { DELETE, PATCH } from "@/app/api/incomes/[id]/route";
import { GET, POST } from "@/app/api/incomes/route";

const dialect = new PgDialect();

function queryResult(rows: Array<Record<string, unknown>>) {
  const result = Promise.resolve(rows) as Promise<Array<Record<string, unknown>>> & {
    orderBy: () => Promise<Array<Record<string, unknown>>>;
  };
  result.orderBy = async () => rows;
  return result;
}

function queryParams(condition: Parameters<PgDialect["sqlToQuery"]>[0]) {
  return dialect.sqlToQuery(condition).params;
}

function ownerId(params: unknown[]) {
  return params.find(
    (value): value is string =>
      typeof value === "string" && value.startsWith("user-"),
  );
}

function configureDbMock() {
  mockState.select.mockImplementation(() => ({
    from: () => ({
      where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => {
        const params = queryParams(condition);
        mockState.whereParams.push(params);
        return queryResult(
          mockState.incomes.filter((income) => income.userId === ownerId(params)),
        );
      },
    }),
  }));

  mockState.insert.mockImplementation(() => ({
    values: (values: Record<string, unknown>) => ({
      returning: async () => {
        const income = { ...values, id: mockState.nextId++, createdAt: new Date() };
        mockState.incomes.push(income);
        return [income];
      },
    }),
  }));

  mockState.update.mockImplementation(() => ({
    set: (values: Record<string, unknown>) => ({
      where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => ({
        returning: async () => {
          const params = queryParams(condition);
          mockState.whereParams.push(params);
          const rowId = params.find((value) => typeof value === "number");
          const income = mockState.incomes.find(
            (row) => row.id === rowId && row.userId === ownerId(params),
          );
          if (!income) return [];
          Object.assign(income, values);
          return [income];
        },
      }),
    }),
  }));

  mockState.delete.mockImplementation(() => ({
    where: (condition: Parameters<PgDialect["sqlToQuery"]>[0]) => ({
      returning: async () => {
        const params = queryParams(condition);
        mockState.whereParams.push(params);
        const rowId = params.find((value) => typeof value === "number");
        const index = mockState.incomes.findIndex(
          (row) => row.id === rowId && row.userId === ownerId(params),
        );
        if (index < 0) return [];
        const [income] = mockState.incomes.splice(index, 1);
        return [{ id: income.id }];
      },
    }),
  }));
}

function incomeRow(id: number, userId: string, amount: number) {
  return {
    id,
    userId,
    amount,
    source: "salary",
    receivedOn: "2026-12-15",
    note: null,
    createdAt: new Date("2026-12-15T00:00:00.000Z"),
  };
}

function idContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("income API user isolation", () => {
  beforeEach(() => {
    mockState.userId = "user-a";
    mockState.nextId = 3;
    mockState.incomes = [incomeRow(1, "user-a", 500_000), incomeRow(2, "user-b", 900_000)];
    mockState.whereParams = [];
    configureDbMock();
  });

  it("lists only the active user's income", async () => {
    const response = await GET(new Request("http://localhost/api/incomes"));

    expect(response.status).toBe(200);
    expect((await response.json()).incomes.map((row: { id: number }) => row.id)).toEqual([1]);
    expect(mockState.whereParams[0]).toContain("user-a");
  });

  it("does not let one user update another user's income", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/incomes/2", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 1 }),
      }),
      idContext("2"),
    );

    expect(response.status).toBe(404);
    expect(mockState.incomes.find((row) => row.id === 2)?.amount).toBe(900_000);
    expect(mockState.whereParams[0]).toContain("user-a");
  });

  it("does not let one user delete another user's income", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/incomes/2", { method: "DELETE" }),
      idContext("2"),
    );

    expect(response.status).toBe(404);
    expect(mockState.incomes.some((row) => row.id === 2)).toBe(true);
    expect(mockState.whereParams[0]).toContain("user-a");
  });

  it("validates input and sets user ownership from the session", async () => {
    const spoofed = await POST(
      new Request("http://localhost/api/incomes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: 100_000,
          source: "salary",
          receivedOn: "2026-12-15",
          userId: "user-b",
        }),
      }),
    );
    expect(spoofed.status).toBe(400);

    const response = await POST(
      new Request("http://localhost/api/incomes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: 100_000,
          source: "salary",
          receivedOn: "2026-12-15",
        }),
      }),
    );

    expect(response.status).toBe(201);
    expect((await response.json()).income.userId).toBe("user-a");
  });

  it("rejects an invalid date range", async () => {
    const response = await GET(
      new Request("http://localhost/api/incomes?from=2026-12-20&to=2026-12-01"),
    );

    expect(response.status).toBe(400);
  });
});
