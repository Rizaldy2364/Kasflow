"use client";

import { useState } from "react";
import { Segments } from "@/components/motion";
import { monthLabel } from "@/lib/history";
import { reveal, revealCard } from "@/components/use-reveals";
import { formatDateIndo, formatRupiah } from "@/lib/format";
import { SpendingCurve } from "./daily-curve";
import type { MonthSummary } from "./dashboard";

export type ChartView = "line" | "bars";

export function ChartHeader({ title, view, setView, children }: {
  title: string; view: ChartView; setView: (view: ChartView) => void; children?: React.ReactNode;
}) {
  return (
    <header className="@container mb-3.5 flex items-center justify-between gap-2">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {children}
      </div>
      <Segments value={view} label={"Tampilan " + title.toLowerCase()}
        className="grid shrink-0 grid-cols-2 rounded-full bg-warm p-[3px] [&>span]:inset-y-[3px]">
        {(["line", "bars"] as const).map(key => {
          const title = key === "line" ? "Garis" : "Batang";
          return <button key={key} type="button" title={title} aria-label={title} aria-pressed={view === key}
            onClick={() => setView(key)}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-text-secondary aria-pressed:text-bg @min-[360px]:px-3">
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8">
              {key === "line" ? <path d="M2 15C5 15 5 7 8 7S11 12 13 12 16 4 18 4" />
                : <path d="M4 16V9M10 16V4M16 16v-5" strokeWidth="3.4" />}
            </svg>
            <span className="hidden @min-[360px]:inline">{title}</span>
          </button>;
        })}
      </Segments>
    </header>
  );
}

export function SpendingChart({ summary, today, report = false }: { summary: MonthSummary; today: string; report?: boolean }) {
  const [view, setView] = useState<ChartView>("line");
  const { byDay, mostExpensiveWeekday } = summary;
  // Include recorded expenses, but don't draw future empty days as real spending.
  const last = byDay.reduce((end, day, i) =>
    day.date <= today || BigInt(day.amount) > 0 ? i : end, 0);
  const days = byDay.slice(0, last + 1);
  return (
    <section {...(!report && revealCard)} className="spending-panel">
      <ChartHeader title="Pengeluaran per hari" view={view} setView={setView}>
        {!report && mostExpensiveWeekday && (
          <p className="mt-0.5 text-xs text-text-secondary">Paling boros: {mostExpensiveWeekday.day}</p>
        )}
      </ChartHeader>
      <div key={view} data-motion={view === "bars" ? "backward" : "forward"}>
        <SpendingCurve empty="Belum ada pengeluaran bulan ini"
          bars={view === "bars" ? { period: monthLabel(summary.ym), total: formatRupiah(BigInt(summary.totalExpenses)) } : undefined}
          samples={days.map(({ date, amount }) => ({ amount, label: formatDateIndo(date), tick: String(Number(date.slice(-2))) }))} />
      </div>
      {report && mostExpensiveWeekday && (
        <footer ref={reveal} data-reveal="row" className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm">
          <span className="text-text-secondary">Hari paling boros</span>
          <p className="flex flex-wrap gap-x-3 font-semibold">{mostExpensiveWeekday.day}
            <span className="font-display wrap-anywhere">{formatRupiah(BigInt(mostExpensiveWeekday.amount))}</span>
          </p>
        </footer>
      )}
    </section>
  );
}
