"use client";

import { reveal, revealCard } from "@/components/use-reveals";
import Link from "next/link";
import { useEffect } from "react";
import type { MonthSummary } from "@/app/(app)/beranda/dashboard";
import { calcBudgetComparison } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";
import { EntryIcon } from "./spending";
import { Skeleton } from "./motion";

type Row = ReturnType<typeof calcBudgetComparison>["rows"][number];
const columns = "grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8";
const tips = "tips-block min-w-0 p-[22px] lg:p-6";
const colors = { good: "text-income", warning: "text-danger", neutral: "text-text-secondary" };

function Comparison({ row }: { row: Row }) {
  return (
    <div ref={reveal} data-reveal="row" className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-4 last:pb-0">
      <dt className="flex items-center gap-3 font-semibold">
        <EntryIcon icon={row.key === "fun" ? "film" : row.key === "saving" ? "saving" : "shopping-bag"}
          tone={row.key === "needs" ? "" : row.key} />
        {row.name}
      </dt>
      <dd className="rounded-full bg-warm px-2.5 py-1 text-xs font-medium text-text-primary">{row.status}</dd>
      <dd className="w-full">
        <div aria-hidden="true" className="relative my-3 h-1 rounded-full bg-border">
          <div className={"budget-fill h-full rounded-full bg-current " + (row.key === "saving" && row.tone === "good" ? "text-(--saving)" : colors[row.tone])}
            style={{ width: Math.min(100, Math.max(0, row.pct)) + "%" }} />
          <div className="absolute -inset-y-1 left-0 border-r-2 border-text-primary after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-surface"
            style={{ width: row.target + "%" }} />
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs wrap-anywhere">
          <span className="font-display text-sm font-semibold">Realisasi {row.percent} · {formatRupiah(row.actual)}</span>
          <span className="text-text-secondary">Target {row.target}% · {formatRupiah(row.targetAmount)}</span>
        </div>
      </dd>
    </div>
  );
}

type Props = { summary?: MonthSummary; today?: string; detailed?: boolean; retry?: () => void };

export function BudgetTips({ summary, today, detailed = false, retry }: Props) {
  const currentMonth = today?.startsWith(summary?.ym ?? "-");
  useEffect(() => {
    if (detailed && currentMonth && location.hash === "#anggaran") {
      document.getElementById("anggaran")?.scrollIntoView();
      history.replaceState(null, "", location.pathname + location.search);
    }
  }, [detailed, currentMonth]);

  const budget = summary?.targets && calcBudgetComparison({
    monthIncomes: BigInt(summary.totalIncomes),
    byType: { needsTotal: BigInt(summary.byType.needsTotal), funTotal: BigInt(summary.byType.funTotal) },
    targets: summary.targets,
    period: today && !today.startsWith(summary.ym) ? "bulan tersebut" : "bulan ini",
  });

  const heading = <h2 className="text-base font-semibold">{detailed ? "Anggaran vs realisasi" : "Tips anggaran"}</h2>;
  const split = detailed && (!summary || !!budget?.rows.length);
  return (
    <section {...(summary && revealCard)} id={detailed ? "anggaran" : undefined} aria-label={detailed ? "Anggaran vs realisasi" : "Tips anggaran"}
      className={detailed ? "min-w-0 scroll-mt-6 text-sm lg:col-span-2" + (split ? "" : " spending-panel")
        : "tips-block min-w-0 scroll-mt-6 px-5 py-5 text-sm lg:col-span-2 md:p-7"}>
      {!split && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
        {heading}
        {!detailed && (summary ? <Link href="/laporan#anggaran" className="grid min-h-11 place-items-center text-[13px] text-text-secondary hover:text-text-primary hover:underline">Lihat rincian</Link>
          : <Skeleton className="my-3 h-5 w-24" />)}
      </div>}
      {!summary ? (
        <div className={detailed ? columns : ""}>
          {detailed && <div className="spending-panel">{heading}<div className="grid divide-y divide-border">{[0, 1, 2].map(i => <div key={i} className="py-4 last:pb-0">
            <Skeleton className="h-[42px] w-1/3" /><Skeleton className="mt-5 mb-3 h-1" /><Skeleton className="h-5 w-4/5" />
          </div>)}</div></div>}
          <div className={detailed ? tips : undefined}>
            {detailed && <Skeleton className="mb-3 h-4 w-24" />}
            <Skeleton className="h-5 w-5/6" />
            {detailed && <Skeleton className="mt-2 h-5 w-3/5" />}
            <Skeleton className="mt-4 h-4 w-2/3" />
          </div>
        </div>
      ) : !budget ? (
        <div role="alert">Target anggaran gagal dimuat.
          <button className="min-h-11 px-3 font-medium underline hover:opacity-70" onClick={retry}>Coba lagi</button>
        </div>
      ) : (
        <div className={split ? columns : ""}>
          {split && <div className="spending-panel">
            {heading}
            <dl className="grid divide-y divide-border">
              {budget.rows.map(row => <Comparison key={row.key} row={row} />)}
            </dl>
          </div>}
          <div {...(detailed && revealCard)} className={split ? tips : undefined}>
            {split && <h3 className="mb-3 text-xs tracking-[.14em] text-text-secondary uppercase">Tips anggaran</h3>}
            {!budget.rows.length ? <p ref={reveal} data-reveal="row">Catat pemasukan untuk melihat perbandingan anggaran pada bulan yang dipilih.</p> : (
              <ul className="grid gap-3">
                {budget.tips.slice(0, detailed ? 3 : 1).map((tip, i) => (
                  <li key={tip} ref={reveal} data-reveal="row">
                    <span className="flex gap-3 leading-relaxed">
                      <span aria-hidden="true" className={"mt-2 size-2 shrink-0 rounded-full bg-current " + colors[budget.priorities[i]?.tone ?? "good"]} />
                      {tip}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs leading-relaxed text-text-secondary">Ini panduan umum, bukan nasihat keuangan profesional.</p>
          </div>
        </div>
      )}
    </section>
  );
}
