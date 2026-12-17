"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { signed, TransactionRow, type Editable, type Transaction } from "@/components/transaction-row";
import { calcTotalMoney } from "@/lib/finance";
import { formatDateIndo, getDayNameIndo } from "@/lib/format";
import { useMonthSummary } from "@/lib/use-month-summary";
import { EditDialog } from "./edit-dialog";

const filters = [
  ["all", "Semua"], ["expense", "Pengeluaran"], ["income", "Pemasukan"], ["adjustment", "Penyesuaian"],
] as const;
const batch = 30;

function shift(ym: string, months: number) {
  const date = new Date(ym + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 7);
}

export function groupDays(rows: Transaction[], limit: number) {
  const days = new Map<string, Transaction[]>();
  for (const row of rows) {
    if (!days.has(row.date)) days.set(row.date, []);
    days.get(row.date)!.push(row);
  }
  let remaining = limit;
  return Array.from(days, ([date, items]) => {
    const sum = (kind: Transaction["kind"]) => items.reduce((acc, item) =>
      item.kind === kind ? acc + BigInt(item.amount) : acc, BigInt(0));
    const subtotal = calcTotalMoney({
      openingBalance: BigInt(0), totalIncomes: sum("income"),
      totalExpenses: sum("expense"), totalAdjustments: sum("adjustment"),
    });
    const visible = items.slice(0, remaining);
    remaining -= visible.length;
    return { date, visible, subtotal };
  });
}

export function History() {
  const params = useSearchParams();
  const ym = params.get("ym") ?? "";
  const initial = filters.find(([key]) => key === params.get("jenis"))?.[0] ?? "all";
  return <HistoryView key={ym + initial} ym={ym} initial={initial} />;
}

function HistoryView({ ym, initial }: { ym: string; initial: Kind }) {
  const [month, setMonth] = useState(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? ym : "");
  const [kind, setKind] = useState<Kind>(initial);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Riwayat</h1>
      <Month key={month} month={month} move={setMonth} kind={kind} filter={setKind} />
    </div>
  );
}

type Kind = typeof filters[number][0];

function Month({ month, move, kind, filter }: {
  month: string; move: (value: string) => void; kind: Kind; filter: (value: Kind) => void;
}) {
  const { result, retry } = useMonthSummary(month);
  const [editing, setEditing] = useState<Editable>();
  const [limit, setLimit] = useState(batch);
  if (result === "error") return (
    <div role="alert" className="py-12 text-center">
      <p>Riwayat gagal dimuat.</p>
      <button className="mt-4 min-h-11 rounded-full bg-text-primary px-6 font-medium text-bg hover:opacity-80" onClick={retry}>Coba lagi</button>
    </div>
  );
  if (!result) return <p role="status" className="py-12 text-center text-text-secondary">Memuat riwayat…</p>;

  const { ym, transactions = [] } = result.summary;
  const monthName = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(ym + "-01T00:00:00Z"));
  const rows = transactions.filter(item => kind === "all" || item.kind === kind);
  const days = groupDays(rows, limit);
  const arrow = "grid size-11 place-items-center rounded-full border border-border bg-surface hover:border-text-primary disabled:opacity-40";


  return (
    <>
      <div className="flex items-center justify-between">
        <button aria-label="Bulan sebelumnya" disabled={ym === "0001-01"} onClick={() => move(shift(ym, -1))} className={arrow}>
          <svg width="20" height="20" aria-hidden="true"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
        <h2 className="font-display text-xl font-semibold">{monthName}</h2>
        <button aria-label="Bulan berikutnya" disabled={ym === "9999-12"} onClick={() => move(shift(ym, 1))} className={arrow}>
          <svg width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
        </button>
      </div>
      <div role="group" aria-label="Jenis transaksi" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {filters.map(([value, label]) => (
          <button key={value} aria-pressed={value === kind} onClick={() => { filter(value); setLimit(batch); }}
            className="min-h-11 rounded-full border border-border text-[13px] font-medium hover:border-text-primary aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg aria-pressed:focus-visible:outline-text-primary">
            {label}
          </button>
        ))}
      </div>
      {rows.length === 0 && (
        <p role="status" className="mt-8 border-t border-border py-12 text-center text-sm text-text-secondary">
          Belum ada {kind === "all" ? "transaksi" : filters.find(([key]) => key === kind)?.[1].toLowerCase()} pada {monthName}.
        </p>
      )}
      {days.map(({ date, visible, subtotal }) => {
        if (!visible.length) return null;
        return (
          <section key={date} className="mt-8">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
              <h3 className="text-[15px] font-semibold">{getDayNameIndo(date)}, {formatDateIndo(date)}</h3>
              <span className="font-display text-[13px] font-medium text-text-secondary"><span className="sr-only">Subtotal </span>{signed(subtotal)}</span>
            </header>
            <ul className="divide-y divide-border">
              {visible.map(row => <TransactionRow key={row.kind + row.id} item={row} onEdit={setEditing} />)}
            </ul>
          </section>
        );
      })}
      {limit < rows.length && (
        <button className="mx-auto mt-6 block min-h-11 rounded-full border border-border px-6 text-sm hover:border-text-primary"
          onClick={() => setLimit(limit + batch)}>Muat lagi</button>
      )}
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={() => { setEditing(undefined); retry(); }} />}
    </>
  );
}
