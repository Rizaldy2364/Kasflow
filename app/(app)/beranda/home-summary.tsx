"use client";

import { useMonthSummary } from "@/lib/use-month-summary";
import { DashboardSkeleton } from "@/components/loading";
import { Dashboard } from "./dashboard";

export function HomeSummary() {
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
    <div className="fresh" aria-busy={refreshing} inert={refreshing}>
      <Dashboard {...result} retry={retry} />
    </div>
  );
}
