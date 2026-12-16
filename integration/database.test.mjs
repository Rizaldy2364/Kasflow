import { expect, it } from "vitest";
import { testDatabase } from "./database.mjs";

const original = "postgresql://ep-original.example.neon.tech/db";
const local = { DATABASE_URL: original };
it.each([undefined, "", "  ", original, original + "?sslmode=require",
  "postgresql://ep-original-pooler.example.neon.tech/db",
  "postgresql://ep-test.example.neon.tech/db?host=ep-original.example.neon.tech",
])("refuses an unsafe integration connection (#%#)", (value) => {
  expect(() => testDatabase({ DATABASE_URL_TEST: value }, local)).toThrow();
});
