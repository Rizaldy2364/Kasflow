"use client";

import { keepDialogFocus } from "@/components/dialog-focus";
import { Pending, Skeleton, leave } from "@/components/motion";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { EntryForm, RupiahField, useRupiah } from "@/components/entry-form";
import { calcBalanceDelta } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";
import { useMonthSummary } from "@/lib/use-month-summary";

function Difference({ delta }: { delta: number }) {
  if (delta === 0) return <span>Tidak ada selisih</span>;
  return (
    <span className={delta > 0 ? "text-income" : "text-danger"}>
      {delta > 0 ? "Bertambah" : "Berkurang"}{" "}
      <strong className="font-display text-lg font-semibold">{delta > 0 ? "+" : "−"}{formatRupiah(Math.abs(delta))}</strong>
    </span>
  );
}

export function BalanceForm() {
  const { result, retry } = useMonthSummary();
  const router = useRouter();
  const field = useRupiah();
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const saving = status === "saving";
  const current = result && result !== "error" ? Number(result.summary.totalMoney) : null;
  const total = result && result !== "error" ? formatRupiah(BigInt(result.summary.totalMoney)) : null;
  const actual = field.value;
  const delta = current !== null && actual !== null ? calcBalanceDelta(current, actual) : null;
  const tooLarge = [current, actual, delta].some(n => n !== null && !Number.isSafeInteger(n));
  const canSave = !tooLarge && delta !== null && delta !== 0 && !saving;

  async function dismiss() {
    const node = dialog.current;
    const exit = await leave(node);
    node?.close();
    exit?.cancel();
  }

  async function confirm() {
    if (!canSave || submitting.current || !dialog.current?.open) return;
    submitting.current = true;
    setStatus("saving");
    try {
      const response = await fetch("/api/balance/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actual_total: actual }),
      });
      if (!response.ok) throw new Error();
      await Promise.all([dismiss(), leave(field.amountInput.current?.form ?? null)]);
      router.replace("/beranda");
    } catch {
      submitting.current = false;
      setStatus("error");
    }
  }

  return (
    <>
      <EntryForm header={<h1 className="text-[30px] leading-tight tracking-tight">Sesuaikan saldo</h1>}
        disabled={!canSave} submitLabel="Simpan"
        onSubmit={event => {
          event.preventDefault();
          if (!canSave) return;
          setStatus("idle");
          dialog.current?.showModal();
        }}>
        <div className="@container border-b border-border pb-4">
          <p className="text-xs tracking-[.14em] text-text-secondary uppercase">Total uang di aplikasi</p>
          {result === "error" ? (
            <div role="alert">
              Saldo gagal dimuat.{" "}
              <button type="button" onClick={retry} className="min-h-11 font-semibold hover:underline">Coba lagi</button>
            </div>
          ) : total ? (
            <p className="fresh large-number mt-2 min-h-[58px] leading-[1.1] tracking-tight wrap-anywhere"
              style={{ fontSize: `min(52px, ${Math.min(16, 166 / total.length)}cqw)` }}>
              {total}
            </p>
          ) : <Skeleton className="mt-2 h-[58px] w-3/4" />}
        </div>
        <RupiahField prominent field={field} label="Jumlah uang sebenarnya" disabled={saving} />
        <div aria-live="polite" aria-atomic="true" className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
          <span className="font-semibold">Selisih</span>
          {tooLarge ? <span role="alert">Nominal terlalu besar.</span> : delta === null ? (
            <span className="text-text-secondary">Belum dihitung</span>
          ) : <Difference delta={delta} />}
        </div>
        <p className="text-[13px] leading-relaxed text-text-secondary">
          Selisih akan dicatat sebagai penyesuaian saldo. Pemasukan dan pengeluaran tetap sama.
        </p>
      </EntryForm>

      <dialog onKeyDown={keepDialogFocus} ref={dialog} aria-labelledby="confirm-title" onCancel={event => { event.preventDefault(); if (!saving) void dismiss(); }}
        className="balance-confirm m-auto w-[calc(100%-2rem)] max-w-sm rounded-[32px] bg-surface p-6 text-text-primary backdrop:bg-black/50">
        <h2 id="confirm-title" className="large-number text-[28px] leading-tight">Sesuaikan saldo?</h2>
        {current !== null && actual !== null && delta !== null && !tooLarge && (
          <dl className="my-5 space-y-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt>Total lama</dt>
              <dd className="large-number text-2xl wrap-anywhere">{formatRupiah(current)}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt>Total baru</dt>
              <dd className="large-number text-2xl wrap-anywhere">{formatRupiah(actual)}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-3">
              <dt>Selisih</dt>
              <dd><Difference delta={delta} /></dd>
            </div>
          </dl>
        )}
        {status === "error" && <p role="alert" className="mb-4 text-sm">Penyesuaian gagal disimpan. Coba lagi.</p>}
        <div className="flex gap-3 text-sm font-semibold">
          <button type="button" disabled={saving} onClick={dismiss}
            className="min-h-12 flex-1 rounded-full border border-border hover:bg-bg">Batal</button>
          <button type="button" disabled={!canSave} onClick={confirm}
            className="min-h-12 flex-1 rounded-full bg-accent text-black hover:brightness-110 disabled:opacity-60">
            {saving ? <Pending>Menyimpan</Pending> : status === "error" ? "Coba lagi" : "Konfirmasi"}
          </button>
        </div>
      </dialog>
    </>
  );
}
