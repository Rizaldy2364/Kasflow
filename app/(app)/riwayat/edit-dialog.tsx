"use client";

import { Pending, leave } from "@/components/motion";
import { useEffect, useRef, useState } from "react";
import { TransactionForm } from "../catat/transaction-form";
import { transactionName, type Transaction } from "@/components/transaction-row";
import { formatRupiah } from "@/lib/format";

export function EditDialog({ item, close, saved }: {
  item: Transaction; close: () => void; saved: () => void;
}) {
  const editor = useRef<HTMLDialogElement>(null);
  const removal = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "deleting" | "error">("idle");

  useEffect(() => {
    editor.current?.showModal();
  }, []);

  async function finish(done: () => void) {
    await Promise.all([leave(editor.current), removal.current?.open && leave(removal.current)]);
    done();
  }

  async function cancel() {
    if (status === "deleting") return;
    setStatus("idle");
    const exit = await leave(removal.current);
    removal.current?.close();
    exit?.cancel();
  }

  async function deleteTransaction() {
    if (status === "deleting") return;
    setStatus("deleting");
    try {
      const endpoint = item.kind === "adjustment" ? "balance/adjust" : item.kind === "income" ? "incomes" : "expenses";
      const response = await fetch(`/api/${endpoint}/${item.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await finish(() => {
        const row = Array.from(document.querySelectorAll<HTMLElement>('[data-row="' + item.kind + item.id + '"]'))
          .find(node => node.getClientRects().length);
        void leave(row ?? null, true);
        saved();
      });
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <dialog ref={editor} aria-label="Ubah transaksi" onCancel={e => { e.preventDefault(); void finish(close); }}
        className="m-auto max-h-dvh w-full max-w-none bg-bg text-text-primary backdrop:bg-black/50 md:max-w-[480px] md:rounded-[32px] md:bg-transparent md:[&>div]:min-h-0 md:[&>div]:py-0">
        <TransactionForm edit={{ item, onCancel: () => finish(close), onSaved: () => finish(saved), onDelete: () => removal.current?.showModal() }} />
      </dialog>
      <dialog ref={removal} aria-labelledby="delete-title" onCancel={e => { e.preventDefault(); cancel(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[32px] bg-surface p-6 text-text-primary backdrop:bg-black/50">
        <h2 id="delete-title" className="text-lg font-semibold">Hapus transaksi?</h2>
        <p className="mt-4 text-sm wrap-anywhere">{transactionName(item)}</p>
        <p className="font-display text-xl font-semibold">{formatRupiah(BigInt(item.amount))}</p>
        <p role="status" className="mt-3 text-sm text-text-secondary">
          {status === "error" && "Transaksi gagal dihapus. Coba lagi."}
        </p>
        <div className="mt-5 flex gap-3 text-sm font-semibold">
          <button onClick={cancel} disabled={status === "deleting"} className="min-h-12 flex-1 rounded-full border border-border hover:bg-bg">
            Batal
          </button>
          <button disabled={status === "deleting"} onClick={deleteTransaction} className="min-h-12 flex-1 rounded-full bg-text-primary text-bg hover:opacity-80 focus-visible:outline-text-primary">
              {status === "deleting" ? <Pending>Menghapus</Pending> : status === "error" ? "Coba lagi" : "Hapus"}
          </button>
        </div>
      </dialog>
    </>
  );
}
