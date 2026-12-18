"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { MonthSummary } from "@/app/(app)/beranda/dashboard";
import { calcBudgetComparison } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";
import { Skeleton, stagger } from "./motion";

type Row = ReturnType<typeof calcBudgetComparison>["rows"][number];
const columns = "grid gap-6 lg:grid-cols-2 lg:gap-12";
const colors = { good: "text-income", warning: "text-danger", neutral: "text-text-secondary" };

function Comparison({ row }: { row: Row }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <dt className="font-semibold">{row.name}</dt>
      <dd className="text-xs text-text-secondary">{row.status}</dd>
      <dd className="w-full">
        <div aria-hidden="true" className="relative mb-2 h-2 rounded-full bg-border">
          <div className={"budget-fill h-full rounded-full bg-current " + colors[row.tone]}
            style={{ width: Math.min(100, Math.max(0, row.pct)) + "%" }} />
          <div className="budget-fill absolute inset-y-0 left-0 border-r-2 border-text-primary after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-surface"
            style={{ width: row.target + "%" }} />
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs wrap-anywhere">
          <span className="font-display text-sm font-semibold">Realisasi {row.percent} · {formatRupiah(row.actual)}</span>
          <span className="text-text-secondary">Target {row.target}% · {formatRupiah(row.targetAmount)}</span>
        </div>
      </dd>
    </div>
  );
}

type Props = { summary?: MonthSummary; today?: string; detailed?: boolean; retry?: () => void };

export function BudgetTips({ summary, today, detailed, retry }: Props) {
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

  return (
    <section id={detailed ? "anggaran" : undefined} aria-label={detailed ? "Anggaran vs realisasi" : "Tips anggaran"}
      className="min-w-0 scroll-mt-6 rounded-[32px] bg-surface px-5 py-5 text-sm lg:col-span-2 md:p-7 dark:border dark:border-border">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="text-base font-semibold">{detailed ? "Anggaran vs realisasi" : "Tips anggaran"}</h2>
        {!detailed && (summary ? <Link href="/laporan#anggaran" className="grid min-h-11 place-items-center text-[13px] text-text-secondary hover:text-text-primary hover:underline">Lihat rincian</Link>
          : <Skeleton className="my-3 h-5 w-24" />)}
      </div>
      {!summary ? (
        <div className={detailed ? columns : ""}>
          {detailed && <div className="grid gap-5">{[0, 1, 2].map(i => <div key={i}>
            <Skeleton className="h-5 w-1/3" /><Skeleton className="my-2 h-2" /><Skeleton className="h-5 w-4/5" />
          </div>)}</div>}
          <div><Skeleton className="h-5 w-5/6" /><Skeleton className="mt-4 h-4 w-2/3" /></div>
        </div>
      ) : !budget ? (
        <div role="alert">Target anggaran gagal dimuat.
          <button className="min-h-11 px-3 font-medium underline hover:opacity-70" onClick={retry}>Coba lagi</button>
        </div>
      ) : (
        <div className={detailed && budget.rows.length ? columns : ""}>
          {detailed && !!budget.rows.length && <dl className="grid gap-5">
            {budget.rows.map(row => <Comparison key={row.key} row={row} />)}
          </dl>}
          <div>
            {detailed && !!budget.rows.length && <h3 className="mb-3 font-semibold">Tips anggaran</h3>}
            {!budget.rows.length ? <p {...stagger(0)}>Catat pemasukan untuk melihat perbandingan anggaran pada bulan yang dipilih.</p> : (
              <ul className="grid gap-3">
                {budget.tips.slice(0, detailed ? 3 : 1).map((tip, i) => (
                  <li key={tip} {...stagger(i)}>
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
