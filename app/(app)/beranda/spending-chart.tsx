import { formatDateIndo, formatRupiah, formatShortRupiah } from "@/lib/format";
import type { MonthSummary } from "./dashboard";

export function SpendingChart({ summary, today }: { summary: MonthSummary; today: string }) {
  const { byDay, mostExpensiveWeekday } = summary;
  // Include recorded expenses, but don't draw future empty days as real spending.
  const last = byDay.reduce((end, day, i) =>
    day.date <= today || BigInt(day.amount) > 0 ? i : end, 0);
  const days = byDay.slice(0, last + 1);
  const peak = days.reduce((best, day, i) =>
    BigInt(day.amount) > BigInt(days[best].amount) ? i : best, 0);
  const amount = BigInt(days[peak].amount);
  const x = last ? peak * 350 / last : 175;
  const y = days.map(day => amount ? 144 - 102 * Number(day.amount) / Number(amount) : 144);
  // Horizontal tangents keep every segment inside its two actual daily values.
  let line = "M0 " + y[0];
  if (!last) line += " H350";
  for (let i = 1; i <= last; i++) {
    const mid = (i - 0.5) * 350 / last;
    line += ` C${mid} ${y[i - 1]} ${mid} ${y[i]} ${i * 350 / last} ${y[i]}`;
  }
  const description = amount
    ? `Pengeluaran harian tertinggi ${formatRupiah(amount)} pada ${formatDateIndo(days[peak].date)}.`
    : "Belum ada pengeluaran bulan ini.";
  return (
    <section className="mt-[30px]">
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">Pengeluaran per hari</h2>
        {mostExpensiveWeekday && (
          <span className="text-xs text-text-secondary">Paling boros: {mostExpensiveWeekday.day}</span>
        )}
      </div>
      <div className={amount > 0 ? "relative h-[150px]" : "relative h-16"} role="img" aria-label={description}>
        <svg viewBox="0 0 350 150" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="spending" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".16" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={line + " V144 H0 Z"} fill="url(#spending)" />
          <path d={line} stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {amount > 0 && <path d={`M${x} 42V144`} stroke="var(--border)" strokeDasharray="3 4" />}
        </svg>
        {amount > 0 ? (
          <>
            <span className="absolute top-[42px] size-3.5 -translate-1/2 rounded-full bg-accent ring-3 ring-bg"
              style={{ left: x / 3.5 + "%" }} />
            <span className="absolute top-0 -translate-x-1/2 rounded-full bg-accent px-3 py-1 font-display text-xs font-semibold text-black"
              style={{ left: `clamp(15%, ${x / 3.5}%, 85%)` }}>
              {formatShortRupiah(Number(amount))}
            </span>
          </>
        ) : (
          <span className="absolute inset-0 grid place-items-center text-sm text-text-secondary">{description}</span>
        )}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between font-display text-[11px] text-text-secondary">
        <span>1</span>
        {last > 1 && <span>{Math.ceil(days.length / 2)}</span>}
        {last > 0 && <span>{days.length}</span>}
      </div>
    </section>
  );
}
