import { splitFunds } from "@/lib/funds";
import { formatRupiah } from "@/lib/format";
import { budgetSchema } from "@/lib/settings";
import { Segments } from "@/components/motion";
import type { Settings } from "@/lib/settings";

export type Budget = [string, string, string];
const presets: Budget[] = [["50", "30", "20"], ["60", "20", "20"]];

export function percentages(data: Pick<Settings, "pctNeeds" | "pctFun" | "pctSaving">): Budget {
  return [String(data.pctNeeds), String(data.pctFun), String(data.pctSaving)];
}

export function parseBudget(values: Budget) {
  const [pctNeeds, pctFun, pctSaving] = values.map(value => /^\d+$/.test(value) ? Number(value) : NaN);
  return { pctNeeds, pctFun, pctSaving };
}

export function BudgetFields({ values, change }: { values: Budget; change: (budget: Budget) => void }) {
  const { pctNeeds, pctFun, pctSaving } = parseBudget(values);
  const total = pctNeeds + pctFun + pctSaving;
  const allocation = budgetSchema.safeParse({ pctNeeds, pctFun, pctSaving });
  const example = allocation.success ? splitFunds(BigInt(1000000), allocation.data) : null;
  const selected = values.join("/");
  return (
    <>
      <h2 className="text-lg font-semibold tracking-tight">Anggaran</h2>
      <p className="mt-1 text-[13px] leading-5 text-hero-label">Perubahan persentase hanya berlaku untuk dana yang masuk setelah disimpan. Pembagian dana sebelumnya tetap.</p>
      <Segments value={selected} label="Pilihan cepat anggaran"
        className="budget-presets mt-5 grid grid-cols-2 rounded-full bg-hero-track p-[3px]">
        {presets.map(preset => (
          <button key={preset[0]} type="button" aria-pressed={selected === preset.join("/")}
            className="min-h-11 rounded-full font-display text-sm font-semibold hover:underline aria-pressed:text-black"
            onClick={() => change(preset)}>{preset.join(" / ")}</button>
        ))}
      </Segments>
      <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.3rem),1fr))] gap-2">
        {["Kepentingan", "Hiburan", "Tabungan"].map((label, i) => (
          <label key={label} className="min-w-0 text-xs text-hero-label">{label}
            <span className="mt-2 flex items-center rounded-2xl border border-hero-muted px-2 focus-within:border-white md:px-3">
              <input type="text" inputMode="numeric" autoComplete="off" value={values[i]}
                aria-label={label} aria-describedby="budget-total" aria-invalid={!/^\d+$/.test(values[i])}
                onChange={e => {
                  const next: Budget = [...values];
                  next[i] = e.target.value;
                  change(next);
                }}
                className="min-h-12 w-full min-w-0 font-display text-xl font-semibold text-white outline-none" />
              <span aria-hidden="true">%</span>
            </span>
          </label>
        ))}
      </div>
      <p id="budget-total" role="status" className="mt-4 text-[13px] leading-5">
        {!Number.isSafeInteger(total) ? "Isi ketiganya dengan bilangan bulat tanpa tanda minus."
          : total === 100 ? "Total 100%" : total < 100 ? "Sisa " + (100 - total) + "%" : "Kelebihan " + (total - 100) + "%"}
      </p>
      {example && <p className="mt-1 text-[13px] leading-5 text-hero-label">
        Rp 1.000.000 dibagi {[example.needs, example.fun, example.savings].map(formatRupiah).join(" / ")}
      </p>}
    </>
  );
}
