"use client";

import { useMonthSummary } from "@/lib/use-month-summary";
import { useState } from "react";
import type { Transaction } from "@/components/transaction-row";
import { EditDialog } from "../riwayat/edit-dialog";
import { DashboardSkeleton } from "@/components/loading";
import { Dashboard } from "./dashboard";

export function HomeSummary() {
  const [editing, setEditing] = useState<Transaction>();
  const { result, retry, refreshing } = useMonthSummary();
  if (!result) return <DashboardSkeleton />;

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
      <div className="fresh" aria-busy={refreshing} inert={refreshing}>
        <Dashboard {...result} retry={retry} onAdjust={setEditing} />
      </div>
      {editing && <EditDialog item={editing} close={() => setEditing(undefined)}
        saved={() => { setEditing(undefined); retry(); }} />}
    </>
  );
}
