"use client";

import { keepDialogFocus, useModal } from "@/components/dialog-focus";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { leave } from "@/components/motion";
import { useState } from "react";
import { TransferForm } from "./transfer-form";
import { TransactionForm } from "../catat/transaction-form";
import { transactionName, type HistoryItem } from "@/components/transaction-row";
import { formatRupiah } from "@/lib/format";

export function EditDialog({ item, close, saved }: {
  item?: HistoryItem; close: () => void; saved: (message?: string) => void;
}) {
  const editor = useModal();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);


  async function finish(done: () => void) {
    await leave(editor.current);
    await done();
  }

  const endpoint = !item || item.kind === "transfer" ? "funds/transfer" : item.kind === "adjustment" ? "balance/adjust" : item.kind === "income" ? "incomes" : "expenses";

  async function deleted() {
    if (!item) return;
    setRemoving(false);
    await finish(async () => {
      const row = Array.from(document.querySelectorAll<HTMLElement>('[data-row="' + item.kind + item.id + '"]'))
        .find(node => node.getClientRects().length);
      await leave(row ?? null, true);
      saved(item.kind === "transfer" ? "Pindah dana dihapus" : undefined);
    });
  }

  return (
    <>
      <dialog onKeyDown={e => { if (e.currentTarget.contains(e.target as Node)) keepDialogFocus(e); }}
        ref={editor} aria-label={item ? "Ubah transaksi" : "Pindahkan dana"}
        onCancel={e => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (!busy) void finish(close); }}
        className="m-auto max-h-dvh w-full max-w-none bg-bg text-text-primary backdrop:bg-black/50 md:max-w-[480px] md:rounded-[32px] md:bg-transparent md:[&>div]:min-h-0 md:[&>div]:py-0">
        {!item || item.kind === "transfer" ? <TransferForm item={item} busy={busy} setBusy={setBusy}
          close={() => finish(close)} saved={() => finish(() => saved(item ? "Pindah dana diperbarui" : "Dana berhasil dipindahkan"))}
          remove={() => setRemoving(true)} /> : <TransactionForm edit={{ item, onCancel: () => finish(close), onSaved: () => finish(saved), onDelete: () => setRemoving(true) }} />}
      </dialog>
      {item && removing && <ConfirmDialog title="Hapus transaksi?" action="Hapus"
        hold={{ request: () => fetch(`/api/${endpoint}/${item.id}`, { method: "DELETE" }), done: deleted }}
        cancel={() => setRemoving(false)}>
        <p className="wrap-anywhere">{transactionName(item)}</p>
        <p className="font-display text-xl font-semibold">{formatRupiah(BigInt(item.amount))}</p>
      </ConfirmDialog>}
    </>
  );
}
