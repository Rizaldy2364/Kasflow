"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { signed, TransactionRow, type Transaction } from "@/components/transaction-row";
import { formatDateIndo, formatRupiah, getDayNameIndo } from "@/lib/format";
import { groups, monthLabel, totals, type Period, type periodRange } from "@/lib/history";
import { EditDialog } from "./edit-dialog";

const filters = [
  ["all", "Semua"], ["expense", "Pengeluaran"], ["income", "Pemasukan"], ["adjustment", "Penyesuaian"],
] as const;
const periods = [["week", "Mingguan"], ["month", "Bulanan"], ["year", "Tahunan"]] as const;
type Kind = typeof filters[number][0];
type Result = { today: string; range: ReturnType<typeof periodRange>; transactions: Transaction[] };
const batch = 30;
const control = "min-h-11 rounded-full px-3 text-[13px] font-medium hover:underline aria-pressed:bg-text-primary aria-pressed:text-bg";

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
        setResult(data);
        setStatus("ready");
      }
    }).catch(() => { if (!signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [date, period, attempt]);

  function reload(nextDate = date, nextPeriod = period) {
    setStatus("loading");
    setPeriod(nextPeriod);
    setDate(nextDate);
    setAttempt(n => n + 1);
  }

  const range = result?.range;
  const rows = result?.transactions.filter(item => kind === "all" || item.kind === kind) ?? [];
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface disabled:opacity-35";
  const loading = status === "loading";
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-3xl font-bold tracking-tight">Riwayat</h1>
      <div className="space-y-2">
        <div role="group" aria-label="Periode" className="grid grid-cols-3 rounded-full bg-border p-1">
          {periods.map(([value, label]) => (
            <button key={value} className={control} aria-pressed={value === period}
              onClick={() => {
                if (value !== period) reload(result && result.range.to < result.today ? date : "", value);
              }}>{label}</button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <button aria-label="Periode sebelumnya" disabled={loading || !range || range.previous < "0001"} onClick={() => reload(range?.previous)} className={arrow}>
            <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
          </button>
          <h2 className="text-center font-display text-base font-semibold">{range?.label}</h2>
          <button aria-label="Periode berikutnya" disabled={loading || !result || result.range.next > result.today} onClick={() => reload(range?.next)} className={arrow}>
            <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
          </button>
        </div>
        <div role="group" aria-label="Jenis transaksi" className="flex overflow-x-auto">
          {filters.map(([value, label]) => (
            <button key={value} aria-pressed={value === kind} onClick={() => setKind(value)} className={control}>{label}</button>
          ))}
        </div>
      </div>
      {status === "error" ? (
        <div role="alert" className="py-12 text-center">
          <p>Riwayat gagal dimuat.</p>
          <button className="mt-4 min-h-11 rounded-full bg-text-primary px-6 font-medium text-bg hover:opacity-80" onClick={() => reload()}>Coba lagi</button>
        </div>
      ) : loading ? <p role="status" className="py-12 text-center text-text-secondary">Memuat riwayat…</p> : (
        <>
          <Summary rows={rows} />
          {!rows.length && <p role="status" className="border-t border-border py-12 text-center text-sm text-text-secondary">
            Belum ada {kind === "all" ? "transaksi" : filters.find(([key]) => key === kind)?.[1].toLowerCase()} pada {range?.label}.
          </p>}
          <List key={kind} rows={rows} annual={period === "year"} edit={setEditing} />
        </>
      )}
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={() => { setEditing(undefined); reload(); }} />}
    </div>
  );
}

function Summary({ rows }: { rows: Transaction[] }) {
  const { income, expense, adjustment, net } = totals(rows);
  return (
    <aside aria-label="Ringkasan periode" className="py-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[["Pemasukan", formatRupiah(income)], ["Pengeluaran", formatRupiah(expense)],
          ["Penyesuaian", signed(adjustment)], ["Bersih", signed(net)]].map(([label, amount]) => (
          <div key={label}>
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="font-display text-sm font-semibold wrap-anywhere">{amount}</dd>
          </div>
        ))}
      </dl>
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
          <section key={date} className="mt-5">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
              <h3 className="text-[15px] font-semibold">{getDayNameIndo(date)}, {formatDateIndo(date)}</h3>
              <span className="font-display text-[13px] font-medium text-text-secondary"><span className="sr-only">Subtotal </span>{signed(net)}</span>
            </header>
            <Rows rows={visible} edit={edit} />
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
      <Rows rows={rows.slice(0, limit)} edit={edit} />
      {limit < rows.length && <More load={() => setLimit(limit + batch)} />}
    </>
  );
}

function Rows({ rows, edit }: ListProps) {
  return <ul className="divide-y divide-border">
    {rows.map(row => <TransactionRow key={row.kind + row.id} item={row} onEdit={edit} />)}
  </ul>;
}

function More({ load }: { load: () => void }) {
  return <button className="mx-auto mt-6 block min-h-11 rounded-full border border-border px-6 text-sm hover:border-text-primary"
    onClick={load}>Muat lagi</button>;
}
