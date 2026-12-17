import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ExpenseForm, formatInput } from "./expense-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

it("menyiapkan input angka dan menunggu kategori serta tanggal sebelum menyimpan", () => {
  const html = renderToStaticMarkup(<ExpenseForm />);
  expect(html).toMatch(/<input[^>]*autoFocus[^>]*inputMode="numeric"/i);
  expect(html).toMatch(/<button type="submit" disabled/);
  for (const label of ["Nominal", "Kategori", "Kepentingan", "Hiburan", "Tanggal", "Catatan"]) {
    expect(html).toContain(label);
  }
});

it("mengelompokkan rupiah saat mengetik dan menghapus angka", () => {
  expect(formatInput("")).toBe("");
  expect(formatInput("0")).toBe("0");
  expect(formatInput("1.5000")).toBe("15.000");
  expect(formatInput("15.00")).toBe("1.500");
  expect(formatInput("9007199254740993")).toBe("9.007.199.254.740.993");
});

it("tidak mengubah nominal negatif atau pecahan berkoma menjadi rupiah positif", () => {
  expect(formatInput("-12000")).toBeNull();
  expect(formatInput("12,50")).toBeNull();
});
