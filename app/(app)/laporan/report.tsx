"use client";

import { reveal, revealCard } from "@/components/use-reveals";
import { TypeBar } from "@/components/spending";
import { LampuTema } from "@/components/lampu-tema";
import { BudgetTips } from "@/components/budget-tips";
import { useEffect, useRef, useState } from "react";
import { Segments, Skeleton } from "@/components/motion";
import { formatRupiah } from "@/lib/format";
import { monthLabel, periodRange } from "@/lib/history";
import { Annual } from "./annual";
import { AdjustmentNote, Categories, Spending } from "./parts";
import { useMonthSummary, useYearSummary } from "@/lib/use-month-summary";
import type { MonthSummary } from "../beranda/dashboard";
import { SpendingChart } from "../beranda/spending-chart";

function Breakdown({ summary }: { summary?: MonthSummary }) {
  const types = summary?.byType;
  return (
    <section className="@container min-w-0 border-border max-lg:border-t max-lg:pt-4 lg:border-l lg:pl-6 xl:pl-8">
      <h2 className="text-sm font-semibold">Komposisi pengeluaran</h2>
      {types ? (
        <>
          <div className="mt-3 mb-4"><TypeBar {...types} /></div>
          <dl className="grid gap-2 @min-[360px]:grid-cols-3">
            {([["Kepentingan", types.needsPct, types.needsTotal], ["Hiburan", types.funPct, types.funTotal], ["Tabungan", types.savingsPct ?? 0, types.savingsTotal ?? 0]] as const)
              .map(([label, share, amount]) => (
                <div key={label} ref={reveal} data-reveal="row" className="flex min-w-0 items-baseline justify-between gap-2 @min-[360px]:block">
                  <dt className="flex flex-wrap items-center gap-x-1.5 text-xs text-text-secondary">
                    <span className={"size-2 rounded-full " + (label === "Tabungan" ? "bg-(--saving)" : label === "Hiburan" ? "bg-accent" : "bg-text-primary")} />
                    {label} <span className="font-display">{share}%</span>
                  </dt>
                  <dd className="text-right font-display text-sm font-semibold wrap-anywhere @min-[360px]:mt-1 @min-[360px]:text-left @min-[360px]:text-base">{formatRupiah(BigInt(amount))}</dd>
                </div>
              ))}
          </dl>
        </>
      ) : (
        <>
          <Skeleton className="mt-3 mb-4 h-1.5" />
          <div className="grid gap-2 @min-[360px]:grid-cols-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-5 @min-[360px]:h-11" />)}</div>
        </>
      )}
    </section>
  );
}

type ReportData = { summary: MonthSummary; today: string; previous?: MonthSummary };

export function Monthly({ data, retry }: { retry?: () => void; data?: ReportData }) {
  const adjustment = data?.summary.adjustments.length ? data.summary.totalAdjustments : null;
  return (
    <div role={data ? undefined : "status"} aria-label={data ? undefined : "Memuat laporan bulanan"}
      className="grid grid-cols-1 content-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
      <div {...(data && revealCard)} className="spending-panel grid gap-4 lg:col-span-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6 xl:gap-8">
        <Spending summary={data?.summary} previous={data?.previous} />
        <Breakdown summary={data?.summary} />
      </div>
      <div {...(data && revealCard)}>
        {data ? (
          <SpendingChart summary={data.summary} today={data.today} report />
        ) : (
          <div className="spending-panel">
            <div className="mb-3.5 flex h-[50px] items-center justify-between gap-2"><Skeleton className="h-6 w-36" /><Skeleton className="h-[50px] w-24 rounded-full" /></div>
            <Skeleton className="h-[150px] lg:h-[clamp(150px,22vh,270px)]" />
            <Skeleton className="mt-2 h-4" />
            <Skeleton className="mt-8 h-[21px]" />
          </div>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-3 lg:contents">
        <div {...(data && revealCard)} className="min-w-0 lg:[contain:size]"><Categories summary={data?.summary} /></div>
        {adjustment !== null && <div className="lg:col-start-2 lg:-mt-3 xl:-mt-5">
          <AdjustmentNote amount={data ? adjustment : undefined} />
        </div>}
      </div>
      <BudgetTips detailed summary={data?.summary} today={data?.today} retry={retry} />
    </div>
  );
}

const arrow = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface disabled:opacity-35";
const tab = "min-h-11 rounded-full px-5 text-[13px] font-semibold text-text-secondary aria-pressed:text-bg";

export function Report() {
  const [annual, setAnnual] = useState(false);
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [direction, setDirection] = useState("fade");
  const header = useRef<HTMLElement>(null);
  // Next can restore a hidden report with a different month or tab selected.
  useEffect(() => {
    if (location.hash !== "#anggaran") return;
    const frame = requestAnimationFrame(() => {
      setAnnual(false);
      setMonth("");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const monthly = useMonthSummary(month);
  const yearly = useYearSummary(annual ? year : null);
  const { result, retry } = annual ? yearly : monthly;
  const monthData = monthly.result === "error" ? undefined : monthly.result;
  const yearData = yearly.result === "error" ? undefined : yearly.result;
  const key = annual ? yearData?.summary.y : monthData?.summary.ym;
  const selected = annual ? year : month;
  // Keep the previous tab mounted until the first response for the new tab arrives.
  const waitingForTab = !result && !!(annual ? monthData : yearData);
  const showAnnual = waitingForTab ? !annual : annual;
  const visibleKey = showAnnual ? yearData?.summary.y : monthData?.summary.ym;
  const pending = waitingForTab || (!!selected && !!key && selected !== key);
  const range = key && periodRange(annual ? "year" : "month", key + (annual ? "-01-01" : "-01"));
  const label = annual ? "Tahun" : "Bulan";

  function move(date: string, way: string) {
    if (annual) setYear(date.slice(0, 4));
    else setMonth(date.slice(0, 7));
    setDirection(way);
  }

  function switchTab(next: boolean) {
    if (annual === next) return;
    setDirection(next ? "forward" : "backward");
    setAnnual(next);
  }

  function openMonth(ym: string) {
    setMonth(ym);
    switchTab(false);
    header.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  return (
    <div className="report">
      <header ref={header} tabIndex={-1} className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-5 outline-none lg:mb-6">
        <h1 className="text-[34px] leading-tight tracking-tight">Laporan</h1>
        <Segments label="Periode laporan" value={annual ? "year" : "month"} className="order-last grid w-full grid-cols-2 rounded-full bg-warm p-[3px] md:order-none md:ml-auto md:w-60">
          <button className={tab} aria-pressed={!annual} onClick={() => switchTab(false)}>Bulanan</button>
          <button className={tab} aria-pressed={annual} onClick={() => switchTab(true)}>Tahunan</button>
        </Segments>
        <LampuTema />
      </header>
      <div className="mb-5 flex min-h-11 items-center justify-center gap-2 border-b border-border pb-2">
        <button className={arrow} aria-label={label + " sebelumnya"} disabled={!range || pending || range.previous < "0001"}
          onClick={() => range && move(range.previous, "backward")}>
          <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
        {visibleKey ? <h2 key={visibleKey} data-motion={direction} aria-live="polite" className="w-36 text-center text-sm text-text-secondary">
          {showAnnual ? visibleKey : monthLabel(visibleKey)}
        </h2> : result === "error" ? <span>{label}</span> : <Skeleton className="h-5 w-36" />}
        <button className={arrow} aria-label={label + " berikutnya"} disabled={!range || pending || !result || result === "error" || range.next > result.today}
          onClick={() => range && move(range.next, "forward")}>
          <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
      </div>
      <div aria-busy={pending || !result} className="fresh min-h-[65dvh]" data-pending={pending || undefined}>
        {result === "error" ? (
          <div role="alert" className="grid min-h-80 place-content-center justify-items-center gap-4 text-sm">
            Laporan gagal dimuat.
            <button onClick={retry} className="min-h-11 rounded-full bg-text-primary px-6 font-semibold text-bg hover:opacity-80">Coba lagi</button>
          </div>
        ) : (
          <div key={visibleKey ?? label} data-motion={direction} inert={pending}>
            {showAnnual ? <Annual data={yearData} open={openMonth} /> : <Monthly retry={retry} data={monthData} />}
          </div>
        )}
      </div>
    </div>
  );
}
