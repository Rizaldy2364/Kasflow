import { expect, it, vi } from "vitest";
import { duration } from "./motion";

it.each([["3500ms", 3500], ["3.5s", 3500], [".18s", 180]])(
  "converts CSS duration %s to milliseconds in dev and production", (value, ms) => {
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => value }));
    try {
      expect(duration({} as Element, "--notice")).toBe(ms);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);
