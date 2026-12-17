"use client";

import { useEffect, useRef, useState } from "react";
import { TransactionForm } from "../catat/transaction-form";
import { transactionName, type Editable } from "@/components/transaction-row";
import { formatRupiah } from "@/lib/format";

export function EditDialog({ item, close, saved }: {
  item: Editable; close: () => void; saved: () => void;
}) {
  const editor = useRef<HTMLDialogElement>(null);
  const removal = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<"idle" | "pending" | "deleting" | "error">("idle");

  useEffect(() => {
    editor.current?.showModal();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, []);

  function cancel() {
    if (status === "deleting") return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setStatus("idle");
    removal.current?.close();
  }

  function scheduleDelete() {
    if (timer.current) return;
    setStatus("pending");
    timer.current = setTimeout(async () => {
      setStatus("deleting");
      try {
        const endpoint = item.kind === "income" ? "incomes" : "expenses";
        const response = await fetch(`/api/${endpoint}/${item.id}`, { method: "DELETE" });
        if (!response.ok) throw new Error();
        saved();
      } catch {
        timer.current = null;
        setStatus("error");
      }
    }, 4000);
  }

  return (
    <>
      <dialog ref={editor} aria-label="Ubah transaksi" onCancel={close}
        className="m-auto max-h-dvh w-full max-w-none bg-bg text-text-primary backdrop:bg-black/50 md:max-w-[480px] md:rounded-[32px] md:bg-transparent md:[&>div]:min-h-0 md:[&>div]:py-0">
        <TransactionForm edit={{ item, onCancel: close, onSaved: saved, onDelete: () => removal.current?.showModal() }} />
      </dialog>
      <dialog ref={removal} aria-labelledby="delete-title" onCancel={e => { e.preventDefault(); cancel(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[32px] bg-surface p-6 text-text-primary backdrop:bg-black/50">
        <h2 id="delete-title" className="text-lg font-semibold">Hapus transaksi?</h2>
        <p className="mt-4 text-sm wrap-anywhere">{transactionName(item)}</p>
        <p className="font-display text-xl font-semibold">{formatRupiah(BigInt(item.amount))}</p>
        <p role="status" className="mt-3 text-sm text-text-secondary">
          {status === "pending" && "Transaksi akan dihapus dalam 4 detik."}
          {status === "deleting" && "Menghapus…"}
          {status === "error" && "Transaksi gagal dihapus. Coba lagi."}
        </p>
        <div className="mt-5 flex gap-3 text-sm font-semibold">
          <button onClick={cancel} disabled={status === "deleting"} className="min-h-12 flex-1 rounded-full border border-border hover:bg-bg">
            {status === "pending" ? "Batalkan hapus" : "Batal"}
          </button>
          {(status === "idle" || status === "error") && (
            <button onClick={scheduleDelete} className="min-h-12 flex-1 rounded-full bg-text-primary text-bg hover:opacity-80 focus-visible:outline-text-primary">
              {status === "error" ? "Coba lagi" : "Hapus"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
