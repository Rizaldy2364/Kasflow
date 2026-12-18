"use client";

import { BudgetTips } from "@/components/budget-tips";
import { useEffect, useRef, useState } from "react";
import { Segments, Skeleton, stagger } from "@/components/motion";
import { formatRupiah } from "@/lib/format";
import { monthLabel, periodRange } from "@/lib/history";
import { Annual } from "./annual";
import { Categories, Spending } from "./parts";
import { useMonthSummary, useYearSummary } from "@/lib/use-month-summary";
import type { MonthSummary } from "../beranda/dashboard";
import { SpendingChart } from "../beranda/spending-chart";

function Breakdown({ summary }: { summary?: MonthSummary }) {
  const types = summary?.byType;
  return (
    <section className="-mx-2 -mt-6 rounded-b-[32px] border-x border-b border-hero-border bg-hero-bg px-6 pb-6 text-white md:mx-0 md:px-7 md:pb-7 lg:mt-0 lg:h-full lg:rounded-[32px] lg:border lg:border-border lg:bg-surface lg:pt-7 lg:text-text-primary">
      <h2 className="sr-only text-[15px] font-semibold lg:not-sr-only">Komposisi pengeluaran</h2>
      {types ? (
        <>
          <div aria-hidden="true" className="mb-4 lg:mt-5 flex h-2.5 overflow-hidden rounded-full bg-[#38383e] lg:bg-border">
            <span className="bg-white lg:bg-text-primary" style={{ width: types.needsPct + "%" }} />
            <span className="bg-accent" style={{ width: types.funPct + "%" }} />
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {([["Kepentingan", types.needsPct, types.needsTotal], ["Hiburan", types.funPct, types.funTotal]] as const)
              .map(([label, share, amount]) => (
                <div key={label}>
                  <dt className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#c7c7cb] lg:text-text-secondary">
                    <span className={"size-2 rounded-[2px] " + (label === "Hiburan" ? "bg-accent" : "bg-white lg:bg-text-primary")} />
                    {label} <span className="font-display">{share}%</span>
                  </dt>
                  <dd className="mt-1 font-display text-base font-semibold wrap-anywhere md:text-lg">{formatRupiah(BigInt(amount))}</dd>
                </div>
              ))}
          </dl>
        </>
      ) : (
        <>
          <Skeleton className="mb-4 lg:mt-5 h-2.5" />
          <div className="grid grid-cols-2 gap-3"><Skeleton className="h-11 md:h-12" /><Skeleton className="h-11 md:h-12" /></div>
        </>
      )}
    </section>
  );
}

type ReportData = { summary: MonthSummary; today: string; previous?: MonthSummary };

export function Monthly({ data, retry }: { retry?: () => void; data?: ReportData }) {
  const adjustment = data?.summary.adjustments.length ? BigInt(data.summary.totalAdjustments) : null;
  return (
    <div role={data ? undefined : "status"} aria-label={data ? undefined : "Memuat laporan bulanan"}
      className="grid grid-cols-1 content-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
      <div {...stagger(0)}><Spending summary={data?.summary} previous={data?.previous} /></div>
      <div {...stagger(1)}><Breakdown summary={data?.summary} /></div>
      <div {...stagger(2)}>
        {data ? (
          <SpendingChart summary={data.summary} today={data.today} report />
        ) : (
          <div className="rounded-[32px] bg-surface px-5 py-6 md:p-7 dark:border dark:border-border">
            <Skeleton className="mb-5 h-4 w-44" />
            <Skeleton className="h-[150px] lg:h-[clamp(150px,22vh,270px)]" />
            <Skeleton className="mt-2 h-4" />
            <Skeleton className="mt-8 h-5" />
          </div>
        )}
      </div>
      <div className="grid content-start gap-6 max-lg:pb-5 xl:gap-8">
        <div {...stagger(3)}><Categories summary={data?.summary} /></div>
        {!data ? <Skeleton className="h-12" /> : adjustment !== null && (
          <div {...stagger(4)}>
            <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-5 py-4 text-sm text-text-secondary">
              Penyesuaian saldo
              <span className="font-display font-semibold text-text-primary wrap-anywhere">
                {adjustment > 0 ? "+" : ""}{formatRupiah(adjustment)}
              </span>
            </p>
          </div>
        )}
      </div>
      <BudgetTips detailed summary={data?.summary} today={data?.today} retry={retry} />
    </div>
  );
}

const arrow = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface disabled:opacity-35";
const tab = "min-h-11 rounded-full px-5 text-[13px] font-medium hover:underline aria-pressed:text-bg";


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
  const pending = !!selected && !!key && selected !== key;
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
    <>
      <header ref={header} tabIndex={-1} className="mb-3 flex flex-col flex-wrap gap-4 outline-none md:flex-row md:items-center md:justify-between md:gap-2 lg:mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Laporan</h1>
        <Segments label="Periode laporan" value={annual ? "year" : "month"} className="grid grid-cols-2 rounded-full bg-border p-0.5">
          <button className={tab} aria-pressed={!annual} onClick={() => switchTab(false)}>Bulanan</button>
          <button className={tab} aria-pressed={annual} onClick={() => switchTab(true)}>Tahunan</button>
        </Segments>
      </header>
      <div className="mb-4 flex min-h-11 items-center justify-between md:justify-center md:gap-4">
        <button className={arrow} aria-label={label + " sebelumnya"} disabled={!range || pending || range.previous < "0001"}
          onClick={() => range && move(range.previous, "backward")}>
          <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
        {key ? <h2 key={key} data-motion={direction} aria-live="polite" className="min-w-0 text-center wrap-anywhere font-display text-lg font-semibold">
          {annual ? key : monthLabel(key)}
        </h2> : result === "error" ? <span>{label}</span> : <Skeleton className="h-5 w-36" />}
        <button className={arrow} aria-label={label + " berikutnya"} disabled={!range || pending || !result || result === "error" || range.next > result.today}
          onClick={() => range && move(range.next, "forward")}>
          <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
      </div>
      <div aria-busy={pending || !result} className="fresh min-h-[65dvh]">
        {result === "error" ? (
          <div role="alert" className="grid min-h-80 place-content-center justify-items-center gap-4 text-sm">
            Laporan gagal dimuat.
            <button onClick={retry} className="min-h-11 rounded-full bg-text-primary px-6 font-semibold text-bg hover:opacity-80">Coba lagi</button>
          </div>
        ) : (
          <div key={key ?? label} data-motion={direction} inert={pending}>
            {annual ? <Annual data={yearData} open={openMonth} /> : <Monthly retry={retry} data={monthData} />}
          </div>
        )}
      </div>
    </>
  );
}
