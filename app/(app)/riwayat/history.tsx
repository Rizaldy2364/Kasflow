"use client";

import { reveal } from "@/components/use-reveals";
import { LampuTema } from "@/components/lampu-tema";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { signed, TransactionRow, type HistoryItem } from "@/components/transaction-row";
import { formatDateIndo, formatRupiah, getDayNameIndo } from "@/lib/format";
import { byCategory } from "@/lib/by-category";
import { duration, Segments, Skeleton, Toast } from "@/components/motion";
import { HistorySkeleton } from "@/components/loading";
import { groups, monthLabel, totals, type Period, type periodRange } from "@/lib/history";
import { EditDialog } from "./edit-dialog";

const filters = [
  ["all", "Semua"], ["expense", "Pengeluaran"], ["income", "Pemasukan"], ["adjustment", "Penyesuaian"], ["transfer", "Pindah dana"],
] as const;
const periods = [["week", "Mingguan"], ["month", "Bulanan"], ["year", "Tahunan"]] as const;
type Kind = typeof filters[number][0];
type Result = { period: Period; direction: number; today: string; range: ReturnType<typeof periodRange>; transactions: HistoryItem[] };
const batch = 30;
const control = "min-h-11 shrink-0 cursor-pointer rounded-full text-[13px] font-semibold text-text-secondary aria-pressed:text-bg";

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
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<HistoryItem>();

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
  const prior = useRef({ label: range?.label, kind });
  const label = range?.label;
  useLayoutEffect(() => {
    const node = list.current;
    const previous = prior.current;
    prior.current = { label, kind };
    if (!node || (previous.label === label && previous.kind === kind) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const order = (value: Kind) => filters.findIndex(([key]) => key === value);
    const x = 14 * (previous.label === label ? Math.sign(order(kind) - order(previous.kind)) : result?.direction ?? 0);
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
    <div className="history grid min-w-0 grid-cols-1 items-start lg:grid-cols-[minmax(0,1fr)_30%] lg:gap-x-6 xl:gap-x-10">
      <div className="mb-5 flex items-center gap-3 lg:col-span-2">
        <h1 className="text-[34px] leading-tight tracking-tight">Riwayat</h1>
        <LampuTema />
      </div>
      <div className="@container min-w-0">
        <div className="grid grid-cols-1 gap-y-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-1">
          <Segments value={period} label="Periode" className="grid grid-cols-3 rounded-full bg-warm p-[3px] lg:max-w-full lg:[&>button]:px-1.5 @min-[600px]:[&>button]:px-3">
            {periods.map(([value, label]) => (
              <button key={value} className={control + " px-2"} aria-pressed={value === period}
                onClick={() => {
                  if (value !== period) reload(result && result.range.to < result.today ? date : "", value);
                }}>{label}</button>
            ))}
          </Segments>
          <div className="flex min-w-0 items-center justify-center gap-1 lg:flex-[1_1_11rem]">
            <button aria-label="Periode sebelumnya" disabled={loading || !range || range.previous < "0001"} onClick={() => reload(range?.previous)} className={arrow}>
              <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
            </button>
            <h2 key={range?.label} data-motion={transition} aria-live="polite" className="min-w-0 text-center text-sm font-medium max-lg:w-44 lg:text-[13px]">{range?.label ?? <Skeleton className="mx-auto h-4 w-28 max-w-full" />}</h2>
            <button aria-label="Periode berikutnya" disabled={loading || !result || result.range.next > result.today} onClick={() => reload(range?.next)} className={arrow}>
              <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
            </button>
          </div>
          <Segments value={kind} label="Jenis transaksi" className="history-filters flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:@max-[780px]:hidden">
            {filters.map(([value, label]) => (
              <button key={value} aria-pressed={value === kind} onClick={() => setKind(value)} className={control + " px-3.5 lg:px-2"}>{label}</button>
            ))}
          </Segments>
          <label className="relative hidden min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border hover:border-text-primary focus-within:ring-2 lg:@max-[780px]:flex">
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
            <div ref={list} className="flow-root min-h-[max(24rem,60dvh)]">
              {!rows.length && <p role="status" className="border-t border-border py-12 text-center text-sm text-text-secondary">
                Belum ada {kind === "all" ? "transaksi" : filters.find(([key]) => key === kind)?.[1].toLowerCase()} pada {range?.label}.
              </p>}
              <List rows={rows} annual={result?.period === "year"} edit={setEditing} />
            </div>
          </div>
        </>
      )}
      {notice && <Toast dismiss={() => setNotice("")}>{notice}</Toast>}
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={message => { setNotice(message ?? ""); setEditing(undefined); reload(); }} />}
    </div>
  );
}

function Summary({ rows, kind, busy }: { busy: boolean; rows: HistoryItem[]; kind: Kind }) {
  const { income, expense, adjustment, net } = totals(rows);
  const categories = byCategory(rows.filter(row => row.kind === "expense")
    .map(row => ({ categoryId: row.categoryId, name: row.name, amount: BigInt(row.amount) })));
  return (
    <aside ref={reveal} data-reveal aria-busy={busy} aria-label="Ringkasan periode" className="mt-4 mb-7 min-w-0 motion-safe:transition-opacity lg:sticky lg:my-0 lg:top-8 lg:col-start-2 lg:row-start-2 lg:row-span-2 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
      <div className="history-summary">
        <h2 className="mb-4 hidden text-[15px] font-semibold lg:block">Ringkasan {kind === "all" ? "periode" : filters.find(([key]) => key === kind)?.[1].toLowerCase()}</h2>
        <dl>
          {[
            ["Pemasukan", formatRupiah(income), "M13 3 3 13m0-8v8h8", "text-hero-income"],
            ["Pengeluaran", formatRupiah(expense), "M3 13 13 3M5 3h8v8", "text-(--nav-active)"],
            ["Penyesuaian", signed(adjustment), "M2 5h12l-3-3m3 9H2l3 3", "text-hero-label"],
            ["Bersih", signed(net), "M2 6h12M2 10h12", "text-white"],
          ].map(([label, amount, icon, tone]) => (
            <div key={label} ref={reveal} data-reveal="row">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-hero-label">
                <svg className={tone} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                  strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
                {label}
              </dt>
              <dd className={"large-number mt-1 tracking-tight wrap-anywhere " + (label === "Pemasukan" ? "text-hero-income" : "")}>{amount}</dd>
            </div>
          ))}
        </dl>
      </div>
      {categories.length > 0 && (
        <div className="mt-4 hidden rounded-[24px] border border-border bg-surface px-5 py-4 lg:block">
          <h3 className="mb-3 text-sm font-semibold">Pengeluaran per kategori</h3>
          <dl className="divide-y divide-border text-[13px]">
            {categories.map(({ categoryId, name, amount }) => (
              <div ref={reveal} data-reveal="row" key={categoryId} className="flex flex-wrap justify-between gap-1 py-2 wrap-anywhere">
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

type ListProps = { rows: HistoryItem[]; edit: (item: HistoryItem) => void };

function List({ rows, annual, edit }: ListProps & { annual: boolean }) {
  const [limit, setLimit] = useState(batch);
  return (
    <>
      {groups(rows, annual).map(({ date, items, offset, income, expense, net }) => {
        if (annual) return (
          <details ref={reveal} data-reveal key={date} className="border-b border-border">
            <summary className="large-number min-h-11 cursor-pointer py-4 text-xl">
              {monthLabel(date)}
              <span className="mt-1 flex flex-wrap justify-between gap-1 font-display text-xs font-medium text-text-secondary">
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
          <section ref={reveal} data-reveal key={date} className="mt-8 first:mt-0 lg:first:mt-7">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h3 className="large-number text-[22px] leading-7">{getDayNameIndo(date)}, {formatDateIndo(date)}</h3>
              <span className="rounded-full bg-warm px-3 py-1 text-xs font-semibold wrap-anywhere"><span className="sr-only">Subtotal </span>{signed(net)}</span>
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
