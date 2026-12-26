import type { Funds } from "@/lib/funds";
import { FundsCard } from "./funds-card";
import { expenseLabels } from "@/lib/expense-types";
import type { CategoryStyle } from "@/lib/summary";
import { expenseTone, EntryIcon, TypeBar } from "@/components/spending";
import { KashflowLogo } from "@/components/wordmark";
import { Fragment, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccountContext } from "@/components/app-navigation";
import { LampuTema } from "@/components/lampu-tema";
import { Skeleton } from "@/components/motion";
import { afterSplash, reveal } from "@/components/use-reveals";
import { monthLabel } from "@/lib/history";
import { BudgetTips } from "@/components/budget-tips";
import type { BudgetTargets } from "@/lib/finance";
import Link from "next/link";
import { formatDateIndo, formatDots, getDayNameIndo, greeting, formatRupiah, formatTransactionAmount } from "@/lib/format";
import { SpendingChart } from "./spending-chart";

import { transactionName, signed, type Adjustment, type Money, type Transaction } from "@/components/transaction-row";

export type MonthSummary = {
  funds?: Funds<Money>;
  alternateBalances?: { funds: Funds<Money>; monthBalance: Money; monthOpeningBalance: Money };
  targets?: BudgetTargets;
  ym: string;
  totalMoney: Money;
  monthBalance: Money;
  monthOpeningBalance: Money;
  totalAdjustments: Money;
  adjustments: Adjustment[];
  totalIncomes: Money;
  totalExpenses: Money;
  categoryStyles?: Record<number, CategoryStyle>;
  byCategory: { categoryId: number; name: string | null; amount: Money }[];
  byType: { needsPct: number; funPct: number; needsTotal: Money; funTotal: Money; savingsTotal?: Money; savingsPct?: number };
  byDay: { date: string; amount: Money }[];
  mostExpensiveWeekday: { day: string; amount: Money } | null;
  recentTransactions: Transaction[];
  transactions?: Transaction[];
};

export function HomeHeader({ timezone }: { timezone?: string }) {
  const profile = useContext(AccountContext);
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return <header className="mb-6 flex items-center gap-3 lg:mb-7">
    <KashflowLogo pulse />
    <div className="min-w-0">
      {timezone && now ? <p className="text-xs text-text-secondary">{greeting(timezone, now)}</p>
        : <Skeleton className="mb-1 h-3 w-24" />}
      <h1 className="sr-only">Beranda</h1>
      {profile ? <p className="truncate font-semibold">{profile.name}</p> : <Skeleton className="h-6 w-32" />}
    </div>
    <LampuTema />
  </header>;
}

function Total({ amount }: { amount: Money }) {
  const number = useRef<HTMLSpanElement>(null);
  const value = BigInt(amount);
  const digits = formatDots(value);
  useLayoutEffect(() => {
    const node = number.current!;
    if (!value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.textContent = "0";
    let frame = 0;
    const cancel = afterSplash(() => {
      const start = performance.now();
      function count(time: number) {
        const progress = Math.min(1, Math.max(0, time - start) / 1100);
        const part = BigInt(Math.round((1 - (1 - progress) ** 3) * 1000000));
        node.textContent = formatDots(value * part / BigInt(1000000));
        if (progress < 1) frame = requestAnimationFrame(count);
      }
      count(start);
    });
    return () => { cancel(); cancelAnimationFrame(frame); };
  }, [value]);
  return <p className="large-number mt-2 mb-1.5 flex items-baseline gap-2 leading-none">
    <span className="sr-only">{formatRupiah(value)}</span>
    <span aria-hidden="true" className="text-[22px] text-text-secondary">{value < 0 ? "−Rp" : "Rp"}</span>
    <span aria-hidden="true" ref={number} className="tracking-[-1px]"
      style={{ fontSize: `min(52px, ${Math.min(17, 158 / digits.length)}cqw)` }}>{digits}</span>
  </p>;
}

function Hero({ data }: { data: MonthSummary }) {
  const { needsPct, funPct, savingsPct = 0 } = data.byType;
  const count = data.adjustments.length;
  const detail = count === 1 ? formatDateIndo(data.adjustments[0].date).slice(0, -5) : count + " kali";
  return <section aria-label="Total uang" className="home-balance @container bg-hero-bg text-xs text-text-secondary">
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="tracking-[.14em] uppercase">Total uang</h2>
      <time dateTime={data.ym}>{monthLabel(data.ym)}</time>
    </div>
    <div className="text-text-primary"><Total amount={data.totalMoney} /></div>
    <div className="flex min-h-11 items-center justify-between gap-3 text-[13px]">
      <div>Saldo awal bulan {formatRupiah(BigInt(data.monthOpeningBalance))}
        <p>Saldo bulan ini {formatRupiah(BigInt(data.monthBalance))}</p>
      </div>
      <Link href="/sesuaikan" className="grid min-h-11 shrink-0 place-items-center px-1 font-semibold text-text-primary underline decoration-accent decoration-2 underline-offset-4">Sesuaikan</Link>
    </div>
    <div className="mt-[18px] text-text-primary"><TypeBar needsPct={needsPct} funPct={funPct} savingsPct={savingsPct} /></div>
    <div className="mt-2.5 flex justify-between gap-2 @max-[315px]:[&_b]:block">
      <span><b className="font-semibold text-text-primary">Kepentingan</b> {needsPct}%</span>
      <span><b className="font-semibold text-text-primary">Hiburan</b> {funPct}%</span>
      <span><b className="font-semibold text-text-primary">Tabungan</b> {savingsPct}%</span>
    </div>
    <div className="home-stats mt-5 grid auto-cols-fr grid-flow-col divide-x divide-border border-t border-border pt-4">
      <p>Pemasukan<strong className="text-income">{BigInt(data.totalIncomes) ? formatTransactionAmount(BigInt(data.totalIncomes), "income") : formatRupiah(0)}</strong></p>
      <p>Pengeluaran<strong className="text-text-primary">{BigInt(data.totalExpenses) ? formatTransactionAmount(BigInt(data.totalExpenses), "expense") : formatRupiah(0)}</strong></p>
      {count > 0 && <Link href={`/riwayat?ym=${data.ym}&jenis=adjustment`} className="hover:underline">
        Penyesuaian<span className="sr-only"> ({detail})</span>
        <strong className="text-text-primary">{signed(data.totalAdjustments)}</strong>
      </Link>}
    </div>
  </section>;
}

function RecentRow({ item }: { item: Transaction }) {
  const income = item.kind === "income";
  const type = item.kind === "expense" ? item.type : undefined;
  const label = type ? expenseLabels[type] : "Pemasukan";
  const icon = item.kind === "expense" ? item.icon ?? "tag" : item.kind;
  return <li ref={reveal} data-reveal="row" className="flex min-h-16 items-center gap-3.5 border-b border-border text-[15px]">
    <EntryIcon icon={icon} tone={income ? "incoming" : expenseTone(type)} />
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">{transactionName(item)}</p>
      <p className="mt-0.5 text-xs text-text-secondary">{item.kind === "adjustment"
        ? formatDateIndo(item.date) : label + " · " + getDayNameIndo(item.date)}</p>
    </div>
    <span className={"max-w-[46%] font-semibold wrap-anywhere " + (income ? "text-income" : "")}>
      {item.kind === "adjustment" ? signed(item.delta) : formatTransactionAmount(BigInt(item.amount), item.kind)}
    </span>
  </li>;
}

export function Dashboard({ summary, today, timezone, retry }: {
  summary: MonthSummary; today: string; timezone?: string; retry?: () => void;
}) {
  // Next.js keeps this page mounted when navigating away. Replay only the charts on return.
  const [visit, setVisit] = useState(0);
  const [alternate, setAlternate] = useState<MonthSummary>();
  const balances = alternate === summary ? summary.alternateBalances : undefined;
  useLayoutEffect(() => () => setVisit(n => n + 1), []);
  const transactions = summary.recentTransactions.slice(0, 10);
  return <>
    <HomeHeader timezone={timezone} />
    <div className="home-grid grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
      <div className="grid min-w-0 content-start gap-6 xl:gap-8">
        <Hero data={balances ? { ...summary, ...balances } : summary} />
        <Fragment key={visit}>
          <SpendingChart summary={summary} today={today} />
          <FundsCard funds={balances?.funds ?? summary.funds} retry={retry}
            onMode={summary.alternateBalances ? mode => setAlternate(mode === summary.funds?.mode ? undefined : summary) : undefined} />
        </Fragment>
      </div>
      <section ref={reveal} data-reveal className="min-w-0 max-lg:order-last lg:rounded-[32px] lg:bg-surface lg:p-6 xl:p-8 lg:dark:border lg:dark:border-border">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2">
          <h2 className="text-[15px] font-semibold">Transaksi terakhir</h2>
          <Link className="grid min-h-11 place-items-center text-[13px] text-text-secondary hover:underline" href="/riwayat">Lihat semua</Link>
        </div>
        {transactions.length ? (
          <ul tabIndex={0} aria-label="Transaksi terakhir, bisa digulir" className="recent-list h-80 overflow-y-auto overscroll-contain">
            {transactions.map(item => <RecentRow key={item.kind + item.id} item={item} />)}
          </ul>
        ) : (
          <div className="flex h-80 flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm text-text-secondary">Catat transaksi pertama bulan ini.</p>
            <Link href="/catat" className="grid min-h-11 place-items-center rounded-full bg-accent px-6 text-sm font-semibold text-black">Catat</Link>
          </div>
        )}
      </section>
      <BudgetTips summary={summary} retry={retry} />
    </div>
  </>;
}
