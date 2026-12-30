"use client";

import { useEffect, useRef, useState } from "react";
import { DeleteEntryButton, EntryForm, RupiahField, useRupiah } from "@/components/entry-form";
import { Pending, Skeleton } from "@/components/motion";
import { expenseColors } from "@/components/spending";
import type { Money, Transfer } from "@/components/transaction-row";
import { expenseLabels, expenseTypes, type ExpenseType } from "@/lib/expense-types";
import { transferPreview } from "@/lib/fund-periods";
import type { Funds } from "@/lib/funds";
import { formatRupiah } from "@/lib/format";
import { transferSchema } from "@/lib/transaction-validation";
import { useSavingsConfirmation } from "@/components/savings-confirmation";

type Balance = { today: string; funds: Funds<Money>; key: string };

export function TransferForm({ item, close, saved, remove, busy, setBusy }: {
  item?: Transfer; close: () => void; saved: () => void; remove: () => void;
  busy: boolean; setBusy: (value: boolean) => void;
}) {
  const field = useRupiah(item?.amount);
  const [from, setFrom] = useState<ExpenseType>(item?.from ?? "needs");
  const [to, setTo] = useState<ExpenseType>(item?.to ?? "fun");
  const [date, setDate] = useState(item?.date);
  const [note, setNote] = useState(item?.note ?? "");
  const [balance, setBalance] = useState<Balance>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const savings = useSavingsConfirmation();
  const key = (date ?? "today") + ":" + attempt;
  useEffect(() => {
    if (date === "") return;
    const controller = new AbortController();
    const params = new URLSearchParams({ preview: "1" });
    if (date) params.set("date", date);
    if (item) params.set("exclude", String(item.id));
    fetch("/api/summary/funds?" + params, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!controller.signal.aborted) {
          setBalance({ ...result, key });
          setFailed(false);
        }
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [date, item, key]);

  const amount = field.value;
  const selected = date ?? balance?.today ?? "";
  const valid = Number.isSafeInteger(amount) && !!amount && amount > 0;
  const preview = balance?.key === key ? transferPreview(balance.funds, from, to, BigInt(valid ? amount : 0)) : null;
  const issue = !valid && field.amount && !field.amountError ? "Masukkan nominal bulat lebih dari nol dalam batas aman."
    : valid && preview && !preview.allowed ? "Nominal melebihi sisa " + expenseLabels[from] + " pada tanggal ini." : "";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (submitting.current || !preview?.allowed) return;
    const input = transferSchema.safeParse({ from, to, date: selected, amount, note: note.trim() || null });
    if (!input.success) return setError("Periksa nominal, tanggal dan kategori.");
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await savings.submit("/api/funds/transfer" + (item ? "/" + item.id : ""), {
        method: item ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input.data),
      });
      if (result && !result.ok) {
        if (result.status === 409) setAttempt(n => n + 1);
        setError((await result.json()).error || "Pindah dana gagal disimpan.");
      } else if (result) {
        saved();
        return;
      }
    } catch {
      setError("Periksa koneksi lalu coba lagi.");
    }
    submitting.current = false;
    setBusy(false);
  }

  return <>{savings.dialog}<EntryForm onBack={() => !busy && close()} header={<>
    <h2 className="text-lg font-semibold">{item ? "Ubah pindah dana" : "Pindahkan dana"}</h2>
    {item && <DeleteEntryButton onClick={remove} disabled={busy} />}
  </>} onSubmit={submit} disabled={busy || !preview?.allowed} error={issue || error}
    submitLabel={busy ? <Pending>Menyimpan</Pending> : item ? "Simpan perubahan" : "Pindahkan dana"}>
    <div onInput={() => setError("")}><RupiahField prominent field={field} label="Nominal" disabled={busy} /></div>
    {(["Dari", "Ke"] as const).map(label => <fieldset key={label} disabled={busy} className="min-w-0">
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {expenseTypes.map(type => <button type="button" key={type} disabled={label === "Ke" && type === from}
          aria-pressed={type === (label === "Dari" ? from : to)}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs font-semibold aria-pressed:border-text-primary aria-pressed:bg-warm disabled:opacity-40"
          onClick={() => {
            setError("");
            if (label === "Ke") setTo(type);
            else { if (type === to) setTo(from); setFrom(type); }
          }}>
          <span className={"size-2 rounded-full " + expenseColors[type]} />{expenseLabels[type]}
        </button>)}
      </div>
    </fieldset>)}
    <label className="entry-line">Tanggal
      <input type="date" required disabled={busy} value={selected} onChange={e => { setDate(e.target.value); setFailed(false); setError(""); }} className="dark:scheme-dark" />
    </label>
    <div className="rounded-2xl bg-warm p-4 text-xs" aria-live="polite">
      <p className="mb-2 font-semibold">Sisa sebelum → sesudah</p>
      {failed ? <button className="min-h-11 underline" type="button" onClick={() => { setAttempt(n => n + 1); setFailed(false); }}>Sisa gagal dimuat. Coba lagi</button>
        : date === "" ? "Pilih tanggal" : !preview ? <Skeleton className="h-12" />
        : ([[from, preview.source, preview.sourceAfter], [to, preview.destination, preview.destinationAfter]] as const)
          .map(([type, before, after]) => <p key={type} className="flex flex-wrap justify-between gap-x-2 py-1">
            {expenseLabels[type]}<span className="wrap-anywhere">{formatRupiah(before)} → {formatRupiah(after)}</span>
          </p>)}
    </div>
    <label className="entry-line">Catatan (opsional)
      <input disabled={busy} value={note} onChange={e => setNote(e.target.value)} placeholder="Tulis catatan" />
    </label>
  </EntryForm></>;
}
