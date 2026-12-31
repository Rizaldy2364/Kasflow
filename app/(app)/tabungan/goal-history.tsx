"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/motion";
import { reveal, revealCard } from "@/components/use-reveals";
import type { savingsActivity } from "@/db/schema";
import { formatDateIndo, formatRupiah } from "@/lib/format";
import type { Goal } from "@/lib/savings";

type Activity = Omit<typeof savingsActivity.$inferSelect, "userId" | "createdAt"> & {
  date: string; time: string; name: string; deleted: boolean;
};
const labels = {
  deposit: "Isi target", release: "Kembali ke tabungan bebas",
  expense: "Dipakai untuk pengeluaran", transfer: "Pindah dana",
};

export function GoalHistory({ goals, revision }: { goals: Goal[]; revision: number }) {
  const [selected, setFilter] = useState("");
  const filter = goals.some(goal => String(goal.id) === selected) ? selected : "";
  return <section {...revealCard} className="min-w-0 rounded-[28px] border border-border bg-surface p-5 md:p-6 lg:order-last">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Riwayat target</h2>
      {goals.length > 0 && <select aria-label="Filter riwayat target" value={filter}
        onChange={e => setFilter(e.target.value)}
        className="min-h-11 min-w-0 max-w-full truncate rounded-2xl border border-border bg-surface px-3 text-sm">
        <option value="">Semua target</option>
        {goals.map(goal => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
      </select>}
    </div>
    <HistoryRows key={filter + "-" + revision} filter={filter} />
  </section>;
}

function HistoryRows({ filter }: { filter: string }) {
  const [rows, setRows] = useState<Activity[]>([]);
  const [before, setBefore] = useState<number>();
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "more" | "done" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (filter) params.set("goal", filter);
    if (before) params.set("before", String(before));
    fetch("/api/savings/history?" + params, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const page: { rows: Activity[]; more: boolean } = await response.json();
        if (controller.signal.aborted) return;
        setRows(current => before ? current.concat(page.rows) : page.rows);
        setStatus(page.more ? "more" : "done");
      }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [filter, before, attempt]);

  return <>
    <ol className="mt-2 divide-y divide-border">
      {rows.map(row => <li key={row.id} ref={reveal} data-reveal="row" className="py-3 text-sm">
        <div className="flex flex-wrap justify-between gap-x-3 font-semibold wrap-anywhere">
          <span>{row.name}{row.deleted && <span className="text-xs font-normal text-text-secondary"> (dihapus)</span>}</span>
          <span className={row.kind === "deposit" ? "text-income" : ""}>
            {row.kind === "deposit" ? "+" : "−"}{formatRupiah(row.amount)}
          </span>
        </div>
        <p className="mt-1 text-xs text-text-secondary">{labels[row.kind]}</p>
        <div className="mt-1 flex flex-wrap justify-between gap-x-2 text-xs text-text-secondary">
          <time dateTime={row.date + "T" + row.time}>{formatDateIndo(row.date)} · {row.time}</time>
          <span>Saldo {formatRupiah(row.balance)}</span>
        </div>
      </li>)}
    </ol>
    {status === "loading" && <div role="status" aria-label="Memuat riwayat target" className="grid gap-3 py-3">
      <Skeleton className="h-5 w-2/3" /><Skeleton className="h-4" /><Skeleton className="h-4 w-4/5" />
    </div>}
    {status === "done" && !rows.length && <p className="text-sm text-text-secondary">
      Belum ada perubahan tercatat. Riwayat dimulai dari perubahan saldo target berikutnya.
    </p>}
    {status === "error" && <p role="alert" className="text-sm">Riwayat gagal dimuat.
      <button className="ml-2 min-h-11 font-semibold underline" onClick={() => {
        setStatus("loading"); retry(n => n + 1);
      }}>Coba lagi</button>
    </p>}
    {status === "more" && <button className="mt-2 min-h-11 w-full rounded-full bg-warm text-sm font-semibold"
      onClick={() => { setStatus("loading"); setBefore(rows.at(-1)?.id); }}>Lihat lebih banyak</button>}
  </>;
}
