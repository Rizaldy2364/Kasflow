"use client";

import { keepDialogFocus, useModal } from "@/components/dialog-focus";
import { useState, type ReactNode } from "react";
import { HoldDelete, type Deletion } from "./hold-delete";
import { leave, Pending } from "./motion";

export function ConfirmDialog({ title, icon, children, action, confirm, cancel, pending, hold, disabled, danger }: {
  icon?: ReactNode;
  hold?: Deletion;
  disabled?: boolean;
  danger?: boolean;
  title: string;
  children: React.ReactNode;
  action: string;
  confirm?: () => void;
  cancel: () => void;
  pending?: string;
}) {
  const [locked, setLocked] = useState(false);
  const dialog = useModal();

  async function dismiss() {
    if (pending || locked) return;
    await leave(dialog.current);
    cancel();
  }

  return (
    <dialog onKeyDown={keepDialogFocus} ref={dialog} aria-label={title} onCancel={e => { e.preventDefault(); void dismiss(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[32px] bg-surface p-6 text-text-primary backdrop:bg-black/50">
      <h2 className={icon ? "flex items-center gap-3 text-lg font-semibold" : "text-lg font-semibold"}>{icon}{title}</h2>
      <div inert={locked} data-delete-summary={hold ? "" : undefined} className="my-5 text-sm leading-relaxed">{children}</div>
      <div className="relative grid grid-cols-2 items-stretch gap-3 text-sm font-semibold">
        <button type="button" disabled={!!pending || locked} onClick={dismiss}
          className="min-h-12 min-w-0 rounded-full border border-border hover:bg-bg">Batal</button>
        {hold ? <HoldDelete {...hold} disabled={disabled} lock={setLocked} /> : (
        <button type="button" disabled={!!pending || disabled} onClick={confirm}
          className={"min-h-12 min-w-0 rounded-full px-2 hover:opacity-80 disabled:opacity-60 " + (danger ? "bg-danger-fill text-black" : "bg-text-primary text-bg")}>
          {pending ? <Pending>{pending}</Pending> : action}
        </button>)}
      </div>
    </dialog>
  );
}
