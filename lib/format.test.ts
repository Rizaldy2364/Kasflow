import { describe, expect, it } from "vitest";
import {
  formatDateIndo,
  formatRupiah,
  formatShortRupiah,
  formatTransactionAmount,
  getDayNameIndo,
  getTodayInTimezone,
} from "./format";

describe("formatRupiah", () => {
  it("formats positive and negative Rupiah amounts", () => {
    expect(formatRupiah(1_050_000)).toBe("Rp 1.050.000");
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(-60_000)).toBe("\u2212Rp 60.000");
  });
});

describe("formatTransactionAmount", () => {
  it("formats expense with minus sign and income with plus sign", () => {
    expect(formatTransactionAmount(60_000, "expense")).toBe("\u221260.000");
    expect(formatTransactionAmount(500_000, "income")).toBe("+500.000");
  });
});

describe("formatShortRupiah", () => {
  it("formats compact chart labels", () => {
    expect(formatShortRupiah(215_000)).toBe("215rb");
    expect(formatShortRupiah(1_500_000)).toBe("1,5jt");
    expect(formatShortRupiah(2_000_000)).toBe("2jt");
    expect(formatShortRupiah(750)).toBe("750");
  });
});

describe("Indonesian date helpers", () => {
  it("computes weekday name and short Indonesian date", () => {
    expect(getDayNameIndo("2026-12-05")).toBe("Sabtu");
    expect(getDayNameIndo("2026-12-07")).toBe("Senin");
    expect(formatDateIndo("2026-12-05")).toBe("5 Des 2026");
  });

  it("returns YYYY-MM-DD in the given timezone", () => {
    expect(getTodayInTimezone("Asia/Jakarta")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
