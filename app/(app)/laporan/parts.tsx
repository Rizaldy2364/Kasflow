import { Skeleton, stagger } from "@/components/motion";
import { formatRupiah } from "@/lib/format";
import { monthLabel } from "@/lib/history";
import type { YearSummary } from "@/lib/use-month-summary";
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
  return change + " " + formatRupiah(delta > 0 ? delta : -delta) + " (" + ratio + ") dari " + label;
}

export function Spending({ summary, previous, annual }: { summary?: Summary; previous?: Summary; annual?: boolean }) {
  const total = summary && formatRupiah(BigInt(summary.totalExpenses));
  return (
    <section className={"@container -mx-2 border-hero-border bg-hero-bg px-6 pt-6 text-white md:mx-0 md:px-7 md:pt-7 lg:h-full lg:rounded-[32px] lg:border lg:pb-7 " + (annual ? "rounded-[32px] border pb-6" : "rounded-t-[32px] border-x border-t")}>
      <h2 className="text-[13px] text-[#c7c7cb]">Total pengeluaran{annual ? " setahun" : ""}</h2>
      {summary && total ? (
        <>
          <p className="mt-1.5 font-display font-bold leading-[1.1] tracking-[-0.034em]"
            style={{ fontSize: `min(44px, ${Math.min(14, 174 / total.length)}cqw)` }}>{total}</p>
          <p className="mt-2 min-h-10 text-[13px] leading-5 text-[#c7c7cb] wrap-anywhere">
            {comparison(summary, previous) ?? (!BigInt(summary.totalExpenses) ? (annual ? "Belum ada pengeluaran tahun ini" : "Belum ada pengeluaran bulan ini") : null)}
          </p>
        </>
      ) : (
        <>
          <Skeleton className="mt-1.5 h-[min(48.4px,15.4cqw)] w-3/4" />
          <div className="mt-2 h-10"><Skeleton className="h-4 w-4/5" /></div>
        </>
      )}
    </section>
  );
}

export function Categories({ summary, annual }: { summary?: Summary; annual?: boolean }) {
  const adjustment = summary && "y" in summary ? summary.totalAdjustments : null;
  const total = BigInt(summary?.totalExpenses ?? 0);
  return (
    <section className={"flex flex-col rounded-[32px] bg-surface px-5 py-6 md:p-7 dark:border dark:border-border" + (annual ? " h-full" : "")}>
      <h2 className="text-[15px] font-semibold">{annual ? "Tiga kategori terbesar" : "Pengeluaran per kategori"}</h2>
      {!summary ? (
        <div className="mt-3">{Array.from({ length: annual ? 3 : 4 }, (_, i) => (
          <div className="py-3" key={i}>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="mt-2 h-1.5" />
          </div>
        ))}</div>
      ) : !total ? (
        <p className="my-auto py-8 text-center text-sm text-text-secondary">
          {"y" in summary ? (summary.hasTransactions ? "Belum ada pengeluaran untuk dirinci." : "Belum ada transaksi pada " + summary.y + ".") : summary.recentTransactions.length ? "Belum ada pengeluaran untuk dirinci." : "Belum ada transaksi pada " + monthLabel(summary.ym) + "."}
        </p>
      ) : (
        <ol className="mt-3">
          {("y" in summary ? summary.topCategories : summary.byCategory).map(({ categoryId, name, amount }, index) => {
            const ratio = Number(amount) / Number(total);
            return (
              <li key={categoryId} {...stagger(index)}>
                <div className="py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium wrap-anywhere">{name ?? "Tanpa kategori"}</span>
                    <span className="ml-auto font-display font-semibold wrap-anywhere">
                      {formatRupiah(BigInt(amount))}
                      <span className="ml-2 inline-block min-w-11 text-right text-xs font-medium text-text-secondary">
                        {shareLabel(ratio)}
                      </span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-border">
                    <div className="h-full min-w-px rounded-full bg-text-primary" style={{ width: ratio * 100 + "%" }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {annual && <div className="mt-auto">
        {!summary ? <Skeleton className="mt-5 h-5 w-2/3" /> : adjustment != null && (
          <p className="mt-5 flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-[13px] text-text-secondary">
            Penyesuaian saldo
            <span className="font-display font-medium wrap-anywhere">
              {BigInt(adjustment) > 0 ? "+" : ""}{formatRupiah(BigInt(adjustment))}
            </span>
          </p>
        )}
      </div>}
    </section>
  );
}
