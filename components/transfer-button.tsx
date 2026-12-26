"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Toast } from "./motion";
import { EditDialog } from "@/app/(app)/riwayat/edit-dialog";

export function TransferButton({ refresh, small }: { refresh?: () => void; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  return <>
    <button type="button" onClick={() => setOpen(true)} className={small
      ? "inline-flex min-h-11 items-center gap-2 px-1 text-[13px] font-semibold text-text-primary underline decoration-accent decoration-2 underline-offset-4"
      : "mt-4 min-h-12 w-full rounded-full bg-accent text-sm font-bold text-black hover:brightness-110"}>
      Pindahkan dana
      {small && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h14l-3-3m3 11H3l3 3" />
      </svg>}
    </button>
    {open && createPortal(<EditDialog close={() => setOpen(false)} saved={message => {
      setOpen(false);
      setToast(message ?? "");
      refresh?.();
    }} />, document.body)}
    {toast && createPortal(<Toast dismiss={() => setToast("")}>{toast}</Toast>, document.body)}
  </>;
}

