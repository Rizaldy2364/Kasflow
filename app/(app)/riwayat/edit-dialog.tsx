"use client";

import { keepDialogFocus, useModal } from "@/components/dialog-focus";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { leave } from "@/components/motion";
import { useState } from "react";
import { TransactionForm } from "../catat/transaction-form";
import { transactionName, type Transaction } from "@/components/transaction-row";
import { formatRupiah } from "@/lib/format";

export function EditDialog({ item, close, saved }: {
  item: Transaction; close: () => void; saved: () => void;
}) {
  const editor = useModal();
  const [removing, setRemoving] = useState(false);


  async function finish(done: () => void) {
    await leave(editor.current);
    await done();
  }

  const endpoint = item.kind === "adjustment" ? "balance/adjust" : item.kind === "income" ? "incomes" : "expenses";

  async function deleted() {
    setRemoving(false);
    await finish(async () => {
      const row = Array.from(document.querySelectorAll<HTMLElement>('[data-row="' + item.kind + item.id + '"]'))
        .find(node => node.getClientRects().length);
      await leave(row ?? null, true);
      saved();
    });
  }

  return (
    <>
      <dialog onKeyDown={keepDialogFocus} ref={editor} aria-label="Ubah transaksi" onCancel={e => { e.preventDefault(); void finish(close); }}
        className="m-auto max-h-dvh w-full max-w-none bg-bg text-text-primary backdrop:bg-black/50 md:max-w-[480px] md:rounded-[32px] md:bg-transparent md:[&>div]:min-h-0 md:[&>div]:py-0">
        <TransactionForm edit={{ item, onCancel: () => finish(close), onSaved: () => finish(saved), onDelete: () => setRemoving(true) }} />
      </dialog>
      {removing && <ConfirmDialog title="Hapus transaksi?" action="Hapus"
        hold={{ request: () => fetch(`/api/${endpoint}/${item.id}`, { method: "DELETE" }), done: deleted }}
        cancel={() => setRemoving(false)}>
        <p className="wrap-anywhere">{transactionName(item)}</p>
        <p className="font-display text-xl font-semibold">{formatRupiah(BigInt(item.amount))}</p>
      </ConfirmDialog>}
    </>
  );
}
