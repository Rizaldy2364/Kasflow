import { useId } from "react";
import { formatDateIndo, formatRupiah, formatShortRupiah } from "@/lib/format";
import type { Money } from "@/components/transaction-row";
import type { MonthSummary } from "./dashboard";

export function SpendingChart({ summary, today, report = false }: { summary: MonthSummary; today: string; report?: boolean }) {
  const { byDay, mostExpensiveWeekday } = summary;
  // Include recorded expenses, but don't draw future empty days as real spending.
  const last = byDay.reduce((end, day, i) =>
    day.date <= today || BigInt(day.amount) > 0 ? i : end, 0);
  const days = byDay.slice(0, last + 1);
  const peak = days.reduce((best, day, i) =>
    BigInt(day.amount) > BigInt(days[best].amount) ? i : best, 0);
  const amount = BigInt(days[peak].amount);
  const panel = report ? "rounded-[32px] bg-surface px-5 py-6 md:p-7 dark:border dark:border-border" : "rounded-[32px] lg:bg-surface lg:p-6 xl:p-8 lg:dark:border lg:dark:border-border";
  if (!amount) return (
    <section className={panel}>
      <h2 className="text-[15px] font-semibold">Pengeluaran per hari</h2>
      <div className="flex h-36 flex-col items-center justify-center gap-4 lg:h-[clamp(170px,25vh,300px)]">
        <svg aria-hidden="true" className="h-16 w-full text-control" viewBox="0 0 350 64" preserveAspectRatio="none">
          <path d="M1 46 C40 46 43 16 75 24 S114 60 156 39 S204 1 234 13 S269 56 304 32 S330 20 349 18"
            fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="text-sm text-text-secondary">Belum ada pengeluaran bulan ini</p>
      </div>
    </section>
  );

  const description = `Pengeluaran harian tertinggi ${formatRupiah(amount)} pada ${formatDateIndo(days[peak].date)}.`;
  return (
    <section className={panel}>
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">Pengeluaran per hari</h2>
        {!report && mostExpensiveWeekday && (
          <span className="text-xs text-text-secondary">Paling boros: {mostExpensiveWeekday.day}</span>
        )}
      </div>
      <SpendingCurve points={days} peak={peak} description={description} />
      <div aria-hidden="true" className="mt-2 flex justify-between font-display text-[11px] text-text-secondary">
        <span>1</span>
        {last > 1 && <span>{Math.ceil(days.length / 2)}</span>}
        {last > 0 && <span>{days.length}</span>}
      </div>
      {report && mostExpensiveWeekday && (
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm">
          <span className="text-text-secondary">Hari paling boros</span>
          <p className="flex flex-wrap gap-x-3 font-semibold">{mostExpensiveWeekday.day}
            <span className="font-display wrap-anywhere">{formatRupiah(BigInt(mostExpensiveWeekday.amount))}</span>
          </p>
        </footer>
      )}
    </section>
  );
}

export function SpendingCurve({ points, peak, low, description, highlight = true }: {
  points: { amount: Money }[];
  peak: number;
  highlight?: boolean;
  low?: number;
  description: string;
}) {
  const gradientId = useId();
  const last = points.length - 1;
  const amount = BigInt(points[peak].amount);
  const x = last ? peak * 350 / last : 175;
  const y = points.map(day => 144 - 102 * Number(day.amount) / Number(amount));
  // Horizontal tangents keep every segment inside its two actual daily values.
  let line = "M0 " + y[0];
  if (!last) line += " H350";
  for (let i = 1; i <= last; i++) {
    const mid = (i - 0.5) * 350 / last;
    line += ` C${mid} ${y[i - 1]} ${mid} ${y[i]} ${i * 350 / last} ${y[i]}`;
  }
  return (
    <div className="relative h-[150px] lg:h-[clamp(150px,22vh,270px)]" role="img" aria-label={description}>
      <svg viewBox="0 0 350 150" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".16" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={line + " V144 H0 Z"} fill={`url(#${gradientId})`} />
        <path d={line} stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {highlight && <path d={`M${x} 42V144`} stroke="var(--text-secondary)" strokeDasharray="3 4" />}
      </svg>
      {low !== undefined && low !== peak && (
        <span className="absolute size-3.5 -translate-1/2 rounded-full border-2 border-text-primary bg-surface"
          style={{ left: low * 100 / last + "%", top: y[low] / 1.5 + "%" }} />
      )}
      {highlight && (
        <>
          <span className="absolute top-[28%] size-3.5 -translate-1/2 rounded-full bg-accent ring-3 ring-bg lg:ring-surface"
            style={{ left: x / 3.5 + "%" }} />
          <span className="absolute top-[calc(28%-42px)] -translate-x-1/2 whitespace-nowrap rounded-full bg-accent px-3 py-1 font-display text-xs font-semibold text-black"
            style={{ left: `clamp(max(15%, 2.5rem), ${x / 3.5}%, min(85%, 100% - 2.5rem))` }}>
            {formatShortRupiah(Number(amount))}
          </span>
        </>
      )}
    </div>
  );
}
