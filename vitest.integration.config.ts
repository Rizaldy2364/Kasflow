import { defineConfig } from "vitest/config";
import base from "./vitest.config";

export default defineConfig({
  ...base,
  test: {
    include: ["integration/**/*.integration.mjs"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
