"use client";

import { useState } from "react";
import { Segments, Skeleton } from "./motion";
import { expenseColors } from "./spending";
import type { Money } from "./transaction-row";
import { reveal } from "./use-reveals";
import { expenseLabels, expenseTypes } from "@/lib/expense-types";
import { fundChart, type Funds } from "@/lib/funds";
import { formatRupiah } from "@/lib/format";

export function FundMode({ mode, account, refresh, onMode }: {
  mode: Funds["mode"]; account?: boolean; refresh?: () => void; onMode?: (mode: Funds["mode"]) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function change(next: Funds["mode"]) {
    if (saving || next === mode) return;
    setSaving(true);
    setFailed(false);
    onMode?.(next);
    try {
      const result = await fetch("/api/settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carryOver: next === "all" }),
      });
      if (!result.ok) throw new Error();
      if (!onMode) refresh?.();
    } catch {
      onMode?.(mode);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return <div aria-busy={saving} className={account ? undefined : "min-w-0"}>
    <Segments label="Rentang dana" value={mode} className={"rounded-full bg-warm p-[3px] [&>span]:inset-y-[3px] " +
      (account ? "grid grid-cols-[1.35fr_1fr]" : "grid grid-flow-col auto-cols-fr")}>
      {(["all", "month"] as const).map(value => <button key={value} type="button" disabled={saving}
        aria-pressed={value === mode} onClick={() => change(value)}
        className={"rounded-full text-xs font-semibold text-text-secondary aria-pressed:text-bg disabled:opacity-70 " +
          (account ? "min-h-11 px-2" : "grid min-h-[34px] min-w-0 cursor-pointer place-content-center auto-cols-max px-1 whitespace-nowrap @min-[340px]:px-2")}>
        {value === "all" ? account ? "Gabungkan semua bulan" : "Semua bulan" : account ? "Pisah per bulan" : "Per bulan"}
      </button>)}
    </Segments>
    {failed && <p role="alert" className="mt-2 text-sm text-danger">Pilihan gagal disimpan. Ketuk lagi untuk mencoba.</p>}
  </div>;
}

export function FundRows({ funds, account = false, started = true }: {
  funds?: Funds<Money>; account?: boolean; started?: boolean;
}) {
  const [delays] = useState(() => funds && fundChart(funds).map(({ offset }, i) =>
    account ? i * 120 : Math.acos(1 - 2 * Math.min(1, offset / 100)) / Math.PI * 1400));
  if (!funds) return expenseTypes.map(key => <div key={key} className={"border-t border-border " + (account ? "py-3" : "py-4")}>
    <Skeleton className="h-5" /><Skeleton className="mt-[9px] mb-1.5 h-1" /><Skeleton className="h-4 w-3/4" />
  </div>);
  return fundChart(funds).map(({ key, remaining, percentage, incoming, used, width }, i) => {
    const delay = delays?.[i] ?? 0;
    return <div key={key} ref={reveal} data-reveal="row" className={"fund-row border-t border-border " + (account ? "py-3" : "py-4")}>
      <div className={"flex flex-wrap items-center gap-x-2.5 text-[14px] font-semibold " + (account ? "leading-5" : "leading-[normal]")}>
        <span className={"size-2.5 rounded-full " + expenseColors[key]} />
        {expenseLabels[key]}
        <span key={String(remaining)} className={"fund-value ml-auto text-right wrap-anywhere " + (account ? "" : "large-number text-[22px] leading-none tracking-tight ") + (remaining < 0 ? "text-danger" : "")}>
          {remaining < 0 && <span className={account ? undefined : "font-sans text-xs font-semibold tracking-normal"}>Melebihi · </span>}{formatRupiah(remaining)}
        </span>
      </div>
      <div className="fund-track mt-[9px] mb-1.5 h-1 overflow-hidden rounded-full bg-warm">
        <div className="fund-flow h-full origin-left" data-flow={started ? "" : undefined} style={{ animationDelay: delay + "ms" }}>
          <div className={"fund-fill h-full origin-left rounded-full " + expenseColors[key]}
            style={{ transform: "scaleX(" + width / 100 + ")" }} />
        </div>
      </div>
      <p className={"text-xs text-text-secondary wrap-anywhere " + (account ? "" : "leading-[normal]")}>
        {account ? "Masuk " + formatRupiah(incoming) + " · Terpakai " + formatRupiah(BigInt(funds.categories[key].spent))
          : (used !== null && BigInt(funds.categories[key].spent) === BigInt(0) ? "Belum terpakai" : "Terpakai " + (used === null ? "—" : used + "%")) + " dari " + formatRupiah(incoming) + " (" + percentage + "%)"}
      </p>
    </div>;
  });
}
