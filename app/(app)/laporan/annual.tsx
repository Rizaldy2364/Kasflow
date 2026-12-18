import { Skeleton, stagger } from "@/components/motion";
import { formatRupiah } from "@/lib/format";
import { monthLabel } from "@/lib/history";
import type { MonthTotal, YearSummary } from "@/lib/use-month-summary";
import { SpendingCurve } from "../beranda/spending-chart";
import { Categories, Spending } from "./parts";

function name(ym: string) {
  return monthLabel(ym).slice(0, -5);
}

function YearChart({ summary }: { summary?: YearSummary }) {
  const points = summary?.months.filter(m => m.ym <= summary.currentMonth) ?? [];
  const high = summary?.mostExpensiveMonth;
  const low = summary?.cheapestMonth;
  const ranked = high && low && BigInt(high.amount) !== BigInt(low.amount);
  const peak = points.reduce((best, point, i) =>
    BigInt(point.amount) > BigInt(points[best].amount) ? i : best, 0);
  const drawable = points.length > 1 && BigInt(points[peak].amount) > 0;
  return (
    <section className="rounded-[32px] lg:bg-surface lg:p-6 xl:p-7 lg:dark:border lg:dark:border-border">
      <h2 className="mb-5 text-[15px] font-semibold">Pengeluaran per bulan</h2>
      {!summary ? (
        <>
          <Skeleton className="h-[150px] lg:h-[clamp(150px,22vh,270px)]" />
          <Skeleton className="mt-2 h-4" />
          <Skeleton className="mt-5 h-16" />
        </>
      ) : (
        <>
          {drawable ? (
            <SpendingCurve points={points} peak={peak} highlight={!!ranked}
              low={ranked ? points.findIndex(m => m.ym === low.ym) : undefined}
              description={points.map(m => name(m.ym) + " " + formatRupiah(BigInt(m.amount))).join(", ")} />
          ) : (
            <div className="grid h-[150px] place-items-center text-center text-sm text-text-secondary lg:h-[clamp(150px,22vh,270px)]">
              {!summary.hasTransactions ? "Belum ada transaksi pada " + summary.y + "."
                : points.length === 1 ? name(points[0].ym) + " " + formatRupiah(BigInt(points[0].amount))
                : "Belum ada pengeluaran untuk dibandingkan."}
            </div>
          )}
          <div aria-hidden="true" className="relative mt-2 h-4 font-display text-[11px] text-text-secondary">
            {drawable && points.map((m, i) => (
              <span key={m.ym} style={{ left: i * 100 / (points.length - 1) + "%" }}
                className={"absolute -translate-x-1/2 whitespace-nowrap " + (points.length > 6 && i % 2 && i !== points.length - 1 ? "max-sm:hidden" : "")}>
                {name(m.ym).slice(0, 3)}
              </span>
            ))}
          </div>
          {ranked ? (
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
              <Rank label="Paling hemat" month={low} />
              <Rank label="Paling boros" month={high} peak />
            </dl>
          ) : (
            <p className="mt-5 min-h-20 border-t border-border pt-4 text-sm text-text-secondary">
              {summary.eligibleMonths < 2 ? "Perbandingan tersedia setelah ada data untuk dua bulan."
                : drawable ? "Pengeluaran setiap bulan yang dibandingkan sama."
                : "Belum ada peringkat bulan untuk tahun ini."}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Rank({ label, month, peak }: { label: string; month: MonthTotal; peak?: boolean }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-xs text-text-secondary">
        <span className={"size-2.5 rounded-full " + (peak ? "bg-accent" : "border-2 border-text-primary")} />
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium">{name(month.ym)}
        <span className="block font-display text-base font-semibold wrap-anywhere">{formatRupiah(BigInt(month.amount))}</span>
      </dd>
    </div>
  );
}

type MonthListProps = { summary?: YearSummary; open: (ym: string) => void };

function MonthList({ summary, open }: MonthListProps) {
  const max = summary?.months.filter(m => m.ym <= summary.currentMonth).reduce((best, { amount }) => BigInt(amount) > best ? BigInt(amount) : best, BigInt(0));
  return (
    <section className="flex h-full flex-col rounded-[32px] bg-surface px-5 py-6 md:p-7 dark:border dark:border-border">
      <h2 className="mb-3 text-[15px] font-semibold">Rincian bulanan</h2>
      {!summary ? Array.from({ length: 12 }, (_, index) => (
        <div key={index} className="flex min-h-14 flex-1 flex-col justify-center gap-2">
          <Skeleton className="h-4 w-3/4" /><Skeleton className="h-1" />
        </div>
      )) : (
        <ol className="grid flex-1 grid-rows-12">
          {summary.months.map(({ ym, amount }, i) => {
            const future = ym > summary.currentMonth;
            return (
              <li key={ym} {...stagger(i)}>
                <button disabled={future} onClick={() => open(ym)}
                  className="group flex h-full min-h-14 w-full flex-col justify-center gap-2 rounded-lg py-2 text-left text-sm enabled:cursor-pointer enabled:hover:bg-bg disabled:text-text-secondary">
                  <span className="flex w-full flex-wrap items-baseline justify-between gap-x-3 font-medium">
                    {name(ym)}
                    <span className="ml-auto flex items-center gap-2 font-display font-semibold wrap-anywhere">
                      {future ? <span aria-label="Belum dimulai">—</span> : formatRupiah(BigInt(amount))}
                      <svg aria-hidden="true" width="12" height="12" className="shrink-0 text-text-secondary group-disabled:invisible">
                        <path d="m4 2 4 4-4 4" stroke="currentColor" strokeWidth="1.5" fill="none" />
                      </svg>
                    </span>
                  </span>
                  <span aria-hidden="true" className="h-1 w-full rounded-full bg-border group-disabled:invisible">
                    <span className="block h-full rounded-full bg-text-primary" style={{ width: (max ? Number(amount) / Number(max) * 100 : 0) + "%" }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function Annual({ data, open }: {
  data?: { summary: YearSummary; previous?: YearSummary };
  open: MonthListProps["open"];
}) {
  return (
    <div role={data ? undefined : "status"} aria-label={data ? undefined : "Memuat laporan tahunan"}
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
      <div className="grid min-w-0 gap-6 xl:gap-8">
        <div {...stagger(0)}><Spending summary={data?.summary} previous={data?.previous} annual /></div>
        <div style={stagger(1).style} className="stagger min-h-[328px] lg:min-h-[clamp(384px,calc(22vh+234px),504px)]">
          <YearChart summary={data?.summary} />
        </div>
        <div style={stagger(2).style} className="stagger min-h-[322px]">
          <Categories summary={data?.summary} annual />
        </div>
      </div>
      <div style={stagger(3).style} className="stagger lg:h-full">
        <MonthList summary={data?.summary} open={open} />
      </div>
    </div>
  );
}
