"use client";

import { useMonthSummary } from "@/lib/use-month-summary";
import { useState } from "react";
import type { Transaction } from "@/components/transaction-row";
import { EditDialog } from "../riwayat/edit-dialog";
import { Dashboard } from "./dashboard";

export function HomeSummary() {
  const [editing, setEditing] = useState<Transaction>();
  const { result, retry } = useMonthSummary();
  if (!result) return (
    <div role="status" className="-mx-2 grid h-80 place-items-center rounded-[32px] bg-hero-bg text-sm text-white">
      Memuat ringkasan bulan ini…
    </div>
  );

  if (result === "error") return (
    <div role="alert" className="py-16 text-center">
      <p>Ringkasan bulan ini gagal dimuat.</p>
      <button
        className="mt-4 min-h-11 rounded-full bg-text-primary px-5 text-sm font-semibold text-bg hover:opacity-80"
        onClick={retry}
      >
        Coba lagi
      </button>
    </div>
  );

  return (
    <>
      <Dashboard {...result} onAdjust={setEditing} />
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={() => { setEditing(undefined); retry(); }} />}
    </>
  );
}
