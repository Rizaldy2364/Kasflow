import { reveal } from "@/components/use-reveals";
import { expenseColors, expenseTone, EntryIcon } from "@/components/spending";
import { Skeleton } from "@/components/motion";
import { formatDots, formatRupiah } from "@/lib/format";
import { monthLabel } from "@/lib/history";
import type { YearSummary } from "@/lib/use-month-summary";
import type { Money } from "@/components/transaction-row";
import type { MonthSummary } from "../beranda/dashboard";

type Summary = MonthSummary | YearSummary;

const percent = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1, style: "percent" });

function shareLabel(ratio: number) {
  return ratio > 0 && ratio < 0.0005 ? "<0,1%" : percent.format(ratio);
}

function comparison(summary: Summary, previous?: Summary) {
  if (!previous || !BigInt(previous.totalExpenses)) return null;
  const base = BigInt(previous.totalExpenses);
  const delta = BigInt(summary.totalExpenses) - base;
  const label = "y" in previous ? previous.y : monthLabel(previous.ym);
  if (!delta) return "Sama dengan " + label;
  const change = delta > 0 ? "Naik" : "Turun";
  const ratio = shareLabel(Math.abs(Number(delta) / Number(base)));
  return <>
    <svg aria-hidden="true" className={"mt-0.5 size-4 shrink-0 " + (delta > 0 ? "text-text-primary" : "text-income")}
      viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6">
      <path d={delta > 0 ? "M3 13 13 3M4 3h9v9" : "M3 3l10 10M4 13h9V4"} />
    </svg>
    <span>{change + " " + formatRupiah(delta > 0 ? delta : -delta) + " (" + ratio + ") dari " + label}</span>
  </>;
}

export function Spending({ summary, previous, annual }: { summary?: Summary; previous?: Summary; annual?: boolean }) {
  const digits = summary && formatDots(BigInt(summary.totalExpenses));
  return (
    <section className="@container flex h-full flex-col justify-center">
      <h2 className="text-xs tracking-[.14em] text-text-secondary uppercase">Total pengeluaran{annual ? " setahun" : ""}</h2>
      {summary && digits ? (
        <>
          <p className="large-number mt-2 flex min-h-[58px] items-baseline gap-2 leading-[1.08] tracking-[-.025em]"
            style={{ fontSize: `min(52px, ${Math.min(17, 155 / digits.length)}cqw)` }}>
            <span className="sr-only">{formatRupiah(BigInt(summary.totalExpenses))}</span>
            <span aria-hidden="true" className="text-[22px] tracking-normal text-text-secondary">Rp</span>
            <span aria-hidden="true">{digits}</span>
          </p>
          <p className="mt-1 flex min-h-10 items-start gap-1.5 text-[13px] leading-5 text-text-secondary wrap-anywhere">
            {comparison(summary, previous) ?? (!BigInt(summary.totalExpenses) ? (annual ? "Belum ada pengeluaran tahun ini" : "Belum ada pengeluaran bulan ini") : null)}
          </p>
        </>
      ) : (
        <>
          <Skeleton className="mt-2 h-[58px] w-3/4" />
          <div className="mt-1 h-10"><Skeleton className="h-4 w-4/5" /></div>
        </>
      )}
    </section>
  );
}

export function Categories({ summary, annual }: { summary?: Summary; annual?: boolean }) {
  const total = BigInt(summary?.totalExpenses ?? 0);
  return (
    <section className={"flex min-w-0 flex-col border-border max-lg:border-y max-lg:py-5" + (annual ? "" : " lg:h-full lg:rounded-[28px] lg:border lg:bg-surface lg:p-6")}>
      <h2 className="text-[15px] font-semibold">{annual ? "Tiga kategori terbesar" : "Pengeluaran per kategori"}</h2>
      {!summary ? (
        <div className="mt-3 overflow-hidden">{Array.from({ length: annual ? 3 : 4 }, (_, i) => (
          <div className="flex items-center gap-3 py-3" key={i}>
            <Skeleton className="size-[42px]" />
            <div className="flex-1"><Skeleton className="h-5 w-3/4" /><Skeleton className="mt-2 h-1" /></div>
          </div>
        ))}</div>
      ) : !total ? (
        <p className="my-auto py-8 text-center text-sm text-text-secondary">
          {"y" in summary ? (summary.hasTransactions ? "Belum ada pengeluaran untuk dirinci." : "Belum ada transaksi pada " + summary.y + ".") : summary.recentTransactions.length ? "Belum ada pengeluaran untuk dirinci." : "Belum ada transaksi pada " + monthLabel(summary.ym) + "."}
        </p>
      ) : (
        <ol className={"mt-3 divide-y divide-border" + (annual ? "" : " lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]")}>
          {("y" in summary ? summary.topCategories : summary.byCategory).map(({ categoryId, name, amount }) => {
            const style = summary.categoryStyles?.[categoryId];
            const type = style?.defaultType ?? "needs";
            const ratio = Number(amount) / Number(total);
            return (
              <li key={categoryId} ref={reveal} data-reveal="row" className="flex items-center gap-3 py-3">
                <EntryIcon icon={style?.icon} tone={expenseTone(type)} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium wrap-anywhere">{name ?? "Tanpa kategori"}</span>
                    <span className="ml-auto font-display font-semibold wrap-anywhere">
                      {formatRupiah(BigInt(amount))}
                      <span className="ml-2 inline-block min-w-11 text-right text-xs font-medium text-text-secondary">
                        {shareLabel(ratio)}
                      </span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-1 rounded-full bg-border">
                    <div className={"budget-fill h-full min-w-px rounded-full " + expenseColors[type]} style={{ width: ratio * 100 + "%" }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function AdjustmentNote({ amount }: { amount?: Money | null }) {
  if (amount === undefined) return <Skeleton className="h-5 w-2/3" />;
  if (amount === null) return null;
  const delta = BigInt(amount);
  return (
    <p ref={reveal} data-reveal="row" className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-text-secondary lg:px-2">
      Penyesuaian saldo
      <span className="font-display font-semibold text-text-primary wrap-anywhere">
        {delta > 0 ? "+" : ""}{formatRupiah(delta)}
      </span>
    </p>
  );
}
