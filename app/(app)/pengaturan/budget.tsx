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
  const selected = values.join("/");
  return (
    <>
      <h2 className="text-lg font-semibold tracking-tight">Anggaran</h2>
      <p className="mt-1 text-[13px] leading-5 text-[#c7c7cb]">Persentase ini menjadi dasar tips anggaran otomatis.</p>
      <Segments value={selected} label="Pilihan cepat anggaran"
        className="budget-presets mt-5 grid grid-cols-2 rounded-full bg-[#303034] p-[3px]">
        {presets.map(preset => (
          <button key={preset[0]} type="button" aria-pressed={selected === preset.join("/")}
            className="min-h-11 rounded-full font-display text-sm font-semibold hover:underline aria-pressed:text-black"
            onClick={() => change(preset)}>{preset.join(" / ")}</button>
        ))}
      </Segments>
      <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.3rem),1fr))] gap-2">
        {["Kebutuhan", "Hiburan", "Tabungan"].map((label, i) => (
          <label key={label} className="min-w-0 text-xs text-[#c7c7cb]">{label}
            <span className="mt-2 flex items-center rounded-2xl border border-[#777780] px-2 focus-within:border-white md:px-3">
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
    </>
  );
}
