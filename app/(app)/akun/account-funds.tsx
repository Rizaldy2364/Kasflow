"use client";

import { useEffect, useState } from "react";
import { FundMode, FundRows } from "@/components/fund-details";
import { Skeleton } from "@/components/motion";
import { TransferButton } from "@/components/transfer-button";
import { reveal, revealCard } from "@/components/use-reveals";
import type { Money } from "@/components/transaction-row";
import { formatRupiah } from "@/lib/format";
import type { Funds } from "@/lib/funds";
import { monthLabel } from "@/lib/history";

type Summary = {
  mode: Funds["mode"]; combined: Funds<Money>; months: { ym: string; funds: Funds<Money> }[];
};

export function AccountFunds({ revision }: { revision?: object }) {
  const [result, setResult] = useState<Summary>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState("");
  useEffect(() => {
    if (!revision) return;
    const controller = new AbortController();
    fetch("/api/summary/funds", { signal: controller.signal, cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!controller.signal.aborted) { setResult(data); setFailed(false); }
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [revision, attempt]);

  function refresh() {
    setBusy(true);
    setFailed(false);
    setAttempt(n => n + 1);
  }

  const panel = "min-w-0 rounded-[28px] border border-border bg-surface p-5 md:p-6";
  if (failed) return <section className={panel} role="alert">Total semua dana gagal dimuat.
    <button type="button" className="min-h-11 px-2 underline" onClick={refresh}>Coba lagi</button>
  </section>;
  if (!result) return <div className={panel} aria-label="Memuat total semua dana" role="status">
    <Skeleton className="h-6 w-2/5" /><Skeleton className="my-4 h-12 w-3/4" />
    <Skeleton className="mb-4 h-[50px] rounded-full" /><FundRows account /><Skeleton className="mt-4 h-12 rounded-full" />
  </div>;
  const { mode, combined, months } = result;
  return <section {...revealCard} aria-busy={busy} inert={busy} className={panel}>
    <h2 className="text-lg font-semibold">Total semua dana</h2>
    <p key={combined.totalRemaining} className="fund-value large-number mt-1 mb-4 text-[clamp(30px,9vw,46px)] leading-tight wrap-anywhere">
      {formatRupiah(BigInt(combined.totalRemaining))}
    </p>
    <FundMode account mode={mode} refresh={refresh} />
    <p className="mt-2 mb-4 text-xs text-text-secondary">Pilihan ini juga mengatur Saldo bulan ini di Beranda. Total uang tetap sama.</p>
    <div key={mode} data-motion={mode === "all" ? "backward" : "forward"} className="min-h-[246px]">
      {mode === "all" ? <FundRows funds={combined} account /> :
        <div className="max-h-[246px] overflow-y-auto overscroll-contain">
          {!months.length && <p className="py-6 text-sm text-text-secondary">Belum ada dana pada periode ini.</p>}
          {months.map(({ ym, funds }) => <div key={ym} ref={reveal} data-reveal="row" className="border-t border-border">
            <button type="button" aria-expanded={selected === ym} onClick={() => setSelected(selected === ym ? "" : ym)}
              className="flex min-h-14 w-full items-center justify-between gap-3 text-left text-sm hover:bg-warm">
              {monthLabel(ym)}<strong className="ml-auto text-right wrap-anywhere">{formatRupiah(BigInt(funds.totalRemaining))}</strong>
              <span aria-hidden="true">{selected === ym ? "−" : "+"}</span>
            </button>
            {selected === ym && <FundRows funds={funds} account />}
          </div>)}
        </div>}
    </div>
    <TransferButton refresh={refresh} />
  </section>;
}
