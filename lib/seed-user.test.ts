import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import {
  DEFAULT_CATEGORIES,
  DEFAULT_TIMEZONE,
  normalizeTimezone,
  seedInitialUserData,
} from "./seed-user";

describe("normalizeTimezone", () => {
  it("keeps valid IANA timezone and falls back on invalid input", () => {
    expect(normalizeTimezone("Asia/Makassar")).toBe("Asia/Makassar");
    expect(normalizeTimezone("Invalid/Zone")).toBe(DEFAULT_TIMEZONE);
    expect(normalizeTimezone(null)).toBe(DEFAULT_TIMEZONE);
  });
});

describe("seedInitialUserData", () => {
  it("is idempotent when called twice for the same user", async () => {
    const storedSettings = new Map<string, { userId: string; timezone: string }>();
    const storedCategories: Array<{ userId: string; name: string }> = [];

    const fakeDb = {
      insert: () => ({
        values: (rows: unknown) => {
          if (Array.isArray(rows)) {
            storedCategories.push(
              ...(rows as Array<{ userId: string; name: string }>),
            );
            return Promise.resolve();
          }
          const row = rows as { userId: string; timezone: string };
          return {
            onConflictDoNothing: () => {
              if (!storedSettings.has(row.userId)) {
                storedSettings.set(row.userId, row);
              }
              return Promise.resolve();
            },
          };
        },
      }),
      select: () => ({
        from: () => ({
          where: () => Promise.resolve(storedCategories),
        }),
      }),
    };

    await seedInitialUserData("user-1", "Asia/Jakarta", fakeDb as never);
    await seedInitialUserData("user-1", "Asia/Jakarta", fakeDb as never);

    expect(storedSettings.size).toBe(1);
    expect(storedCategories).toHaveLength(DEFAULT_CATEGORIES.length);
  });
});
