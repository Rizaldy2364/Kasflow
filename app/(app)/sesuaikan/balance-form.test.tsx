import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { BalanceForm } from "./balance-form";

const input = vi.hoisted(() => ({ value: null as number | null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/use-month-summary", () => ({
  useMonthSummary: () => ({ result: { summary: { totalMoney: 65000 } } }),
}));
vi.mock("@/components/entry-form", async importOriginal => ({
  ...await importOriginal<typeof import("@/components/entry-form")>(),
  useRupiah: () => ({ value: input.value, amount: input.value?.toString() ?? "" }),
}));

it.each([
  [null, "Belum dihitung", true],
  [65000, "Tidak ada selisih", true],
  [0, "Berkurang", false],
  [100000, "Bertambah", false],
] as const)("menampilkan selisih untuk jumlah %s", (value, label, disabled) => {
  input.value = value;
  const html = renderToStaticMarkup(<BalanceForm />);
  expect(html).toContain("Rp 65.000");
  expect(html).toContain(label);
  expect(html.includes('<button type="submit" disabled')).toBe(disabled);
  if (!disabled) {
    const confirmation = html.slice(html.indexOf("<dialog"));
    expect(confirmation).toContain("Rp 65.000");
    expect(confirmation).toContain(value === 0 ? "Rp 0" : "Rp 100.000");
    expect(confirmation).toContain(value === 0 ? "Berkurang" : "Rp 35.000");
  }
});
