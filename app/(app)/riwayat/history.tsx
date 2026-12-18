"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { signed, TransactionRow, type Transaction } from "@/components/transaction-row";
import { formatDateIndo, formatRupiah, getDayNameIndo } from "@/lib/format";
import { byCategory } from "@/lib/by-category";
import { duration, Segments } from "@/components/motion";
import { HistorySkeleton } from "@/components/loading";
import { groups, monthLabel, totals, type Period, type periodRange } from "@/lib/history";
import { EditDialog } from "./edit-dialog";

const filters = [
  ["all", "Semua"], ["expense", "Pengeluaran"], ["income", "Pemasukan"], ["adjustment", "Penyesuaian"],
] as const;
const periods = [["week", "Mingguan"], ["month", "Bulanan"], ["year", "Tahunan"]] as const;
type Kind = typeof filters[number][0];
type Result = { period: Period; direction: number; today: string; range: ReturnType<typeof periodRange>; transactions: Transaction[] };
const batch = 30;
const control = "min-h-11 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium hover:underline aria-pressed:text-bg";

export function History() {
  const params = useSearchParams();
  const ym = params.get("ym") ?? "";
  const initial = filters.find(([key]) => key === params.get("jenis"))?.[0] ?? "all";
  return <HistoryView key={ym + initial} ym={ym} initial={initial} />;
}

function HistoryView({ ym, initial }: { ym: string; initial: Kind }) {
  const [date, setDate] = useState(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? ym + "-01" : "");
  const [period, setPeriod] = useState<Period>("month");
  const [kind, setKind] = useState<Kind>(initial);
  const [result, setResult] = useState<Result>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [direction, setDirection] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState<Transaction>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const query = new URLSearchParams({ period });
    if (date) query.set("date", date);
    fetch("/api/history?" + query, { signal, cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error();
      const data: Result = await response.json();
      if (!signal.aborted) {
        setResult({ ...data, period, direction });
        setStatus("ready");
      }
    }).catch(() => { if (!signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [date, period, attempt, direction]);

  function reload(nextDate = date, nextPeriod = period) {
    const order = (key: Period) => periods.findIndex(([value]) => value === key);
    setDirection(nextPeriod !== period ? Math.sign(order(nextPeriod) - order(period))
      : nextDate === date ? 0 : nextDate > (range?.from ?? "") ? 1 : -1);
    setStatus("loading");
    setPeriod(nextPeriod);
    setDate(nextDate);
    setAttempt(n => n + 1);
  }

  const range = result?.range;
  const transition = result?.direction === 1 ? "forward" : result?.direction === -1 ? "backward" : "fade";
  const list = useRef<HTMLDivElement>(null);
  const label = range?.label;
  useLayoutEffect(() => {
    const node = list.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const x = node.dataset.period === label ? 0 : -(result?.direction ?? 0) * 10;
    node.dataset.period = label;
    const animation = node.animate([
      { opacity: .4, transform: "translateX(" + x + "px)" },
      { opacity: 1, transform: "none" },
    ], { duration: duration(node, "--page"), easing: getComputedStyle(node).getPropertyValue("--ease-slide").trim() });
    return () => animation.cancel();
  }, [label, kind, result?.direction]);
  const rows = result?.transactions.filter(item => kind === "all" || item.kind === kind) ?? [];
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface disabled:opacity-35";
  const loading = status === "loading";
  return (
    <div className="grid min-w-0 grid-cols-1 items-start lg:grid-cols-[minmax(0,1fr)_30%] lg:gap-x-6 xl:gap-x-10">
      <h1 className="mb-2 text-2xl md:mb-5 md:text-3xl lg:col-span-2 font-bold tracking-tight">Riwayat</h1>
      <div className="@container min-w-0">
        <div className="md:flex md:flex-wrap md:items-center md:justify-between md:gap-1">
          <Segments value={period} label="Periode" className="grid grid-cols-3 rounded-full bg-border p-0.5 md:max-w-full md:[&>button]:px-1.5 @min-[600px]:[&>button]:px-3">
            {periods.map(([value, label]) => (
              <button key={value} className={control} aria-pressed={value === period}
                onClick={() => {
                  if (value !== period) reload(result && result.range.to < result.today ? date : "", value);
                }}>{label}</button>
            ))}
          </Segments>
          <div className="flex min-w-0 items-center justify-between md:flex-[1_1_11rem] md:justify-center">
            <button aria-label="Periode sebelumnya" disabled={loading || !range || range.previous < "0001"} onClick={() => reload(range?.previous)} className={arrow}>
              <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
            </button>
            <h2 key={range?.label} data-motion={transition} className="text-center font-display text-[15px] font-semibold md:text-[13px] @min-[600px]:text-[15px]">{range?.label}</h2>
            <button aria-label="Periode berikutnya" disabled={loading || !result || result.range.next > result.today} onClick={() => reload(range?.next)} className={arrow}>
              <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
            </button>
          </div>
          <Segments value={kind} label="Jenis transaksi" className="flex gap-1 overflow-x-auto max-md:[&>button]:flex-1 max-md:[&>button]:px-1 [scrollbar-width:none] md:hidden @min-[780px]:flex">
            {filters.map(([value, label]) => (
              <button key={value} aria-pressed={value === kind} onClick={() => setKind(value)} className={control + " border border-border aria-pressed:border-transparent"}>{label}</button>
            ))}
          </Segments>
          <label className="relative hidden min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border hover:border-text-primary focus-within:ring-2 md:flex @min-[780px]:hidden">
            <svg aria-hidden="true" className="pointer-events-none absolute @min-[570px]:hidden" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.7">
              <path d="M1 4h16M4 9h10M7 14h4" />
            </svg>
            <select aria-label="Jenis transaksi" value={kind} onChange={e => setKind(e.target.value as Kind)}
              className="h-11 w-11 cursor-pointer appearance-none rounded-full text-xs font-medium opacity-0 dark:scheme-dark @min-[570px]:w-auto @min-[570px]:appearance-auto @min-[570px]:px-3 @min-[570px]:opacity-100">
              {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </div>
      {status === "error" ? (
        <div role="alert" className="py-12 text-center">
          <p>Riwayat gagal dimuat.</p>
          <button className="mt-4 min-h-11 rounded-full bg-text-primary px-6 font-medium text-bg hover:opacity-80" onClick={() => reload()}>Coba lagi</button>
        </div>
      ) : loading && !result ? <HistorySkeleton /> : (
        <>
          <Summary rows={rows} kind={kind} busy={loading} />
          <div aria-busy={loading} inert={loading} className="fresh min-w-0 overflow-x-clip pb-6 lg:col-start-1">
            <div ref={list} className="flow-root min-h-[max(18rem,50dvh)]">
              {!rows.length && <p role="status" className="border-t border-border py-12 text-center text-sm text-text-secondary">
                Belum ada {kind === "all" ? "transaksi" : filters.find(([key]) => key === kind)?.[1].toLowerCase()} pada {range?.label}.
              </p>}
              <List rows={rows} annual={result?.period === "year"} edit={setEditing} />
            </div>
          </div>
        </>
      )}
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={() => { setEditing(undefined); reload(); }} />}
    </div>
  );
}

function Summary({ rows, kind, busy }: { busy: boolean; rows: Transaction[]; kind: Kind }) {
  const { income, expense, adjustment, net } = totals(rows);
  const categories = byCategory(rows.filter(row => row.kind === "expense")
    .map(row => ({ categoryId: row.categoryId, name: row.name, amount: BigInt(row.amount) })));
  return (
    <aside aria-busy={busy} aria-label="Ringkasan periode" className="fresh py-3 lg:sticky lg:top-8 lg:col-start-2 lg:row-start-2 lg:row-span-2 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:rounded-[28px] lg:border lg:border-border lg:bg-surface lg:p-5 xl:p-7">
      <h2 className="mb-5 hidden text-base font-semibold lg:block">Ringkasan {kind === "all" ? "periode" : filters.find(([key]) => key === kind)?.[1].toLowerCase()}</h2>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:gap-4">
        {[["Pemasukan", formatRupiah(income)], ["Pengeluaran", formatRupiah(expense)],
          ["Penyesuaian", signed(adjustment)], ["Bersih", signed(net)]].map(([label, amount]) => (
          <div key={label} className="lg:flex lg:flex-wrap lg:items-baseline lg:justify-between lg:gap-1 lg:last:border-t lg:last:border-border lg:last:pt-4">
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className={"font-display text-sm font-semibold wrap-anywhere xl:text-base " + (label === "Pemasukan" ? "text-income" : "")}>{amount}</dd>
          </div>
        ))}
      </dl>
      {categories.length > 0 && (
        <div className="mt-6 hidden border-t border-border pt-5 lg:block">
          <h3 className="mb-3 text-sm font-semibold">Pengeluaran per kategori</h3>
          <dl className="space-y-2 text-xs">
            {categories.map(({ categoryId, name, amount }) => (
              <div key={categoryId} className="flex flex-wrap justify-between gap-1 wrap-anywhere">
                <dt className="text-text-secondary">{name}</dt>
                <dd className="font-display font-medium">{formatRupiah(amount)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </aside>
  );
}

type ListProps = { rows: Transaction[]; edit: (item: Transaction) => void };

function List({ rows, annual, edit }: ListProps & { annual: boolean }) {
  const [limit, setLimit] = useState(batch);
  return (
    <>
      {groups(rows, annual).map(({ date, items, offset, income, expense, net }) => {
        if (annual) return (
          <details key={date} className="border-b border-border">
            <summary className="cursor-pointer py-4 text-sm font-semibold hover:underline">
              {monthLabel(date)}
              <span className="mt-1 flex flex-wrap justify-between gap-1 font-display text-xs font-medium">
                <span className="text-income">Masuk {formatRupiah(income)}</span>
                <span>Keluar {formatRupiah(expense)}</span>
              </span>
            </summary>
            <MonthRows rows={items} edit={edit} />
          </details>
        );
        if (offset >= limit) return null;
        const visible = items.slice(0, limit - offset);
        return (
          <section key={date} className="mt-4 first:mt-1 lg:mt-7 lg:first:mt-7">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
              <h3 className="text-[15px] font-semibold">{getDayNameIndo(date)}, {formatDateIndo(date)}</h3>
              <span className="font-display text-[13px] font-medium text-text-secondary"><span className="sr-only">Subtotal </span>{signed(net)}</span>
            </header>
            <Rows offset={offset} rows={visible} edit={edit} />
          </section>
        );
      })}
      {!annual && limit < rows.length && <More load={() => setLimit(limit + batch)} />}
    </>
  );
}

function MonthRows({ rows, edit }: ListProps) {
  const [limit, setLimit] = useState(batch);
  return (
    <>
      <Rows showDate rows={rows.slice(0, limit)} edit={edit} />
      {limit < rows.length && <More load={() => setLimit(limit + batch)} />}
    </>
  );
}

function Rows({ rows, edit, showDate, offset = 0 }: ListProps & { offset?: number; showDate?: boolean }) {
  return <ul className="divide-y divide-border">
    {rows.map((row, index) => <TransactionRow index={offset + index} key={row.kind + row.id} item={row} onEdit={edit} showDate={showDate} />)}
  </ul>;
}

function More({ load }: { load: () => void }) {
  return <button className="mx-auto mt-6 block min-h-11 rounded-full border border-border px-6 text-sm hover:border-text-primary"
    onClick={load}>Muat lagi</button>;
}
