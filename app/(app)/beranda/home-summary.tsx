"use client";

import { useEffect, useState } from "react";
import { getTodayInTimezone } from "@/lib/format";
import { Dashboard, type MonthSummary } from "./dashboard";

async function read(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Gagal memuat Beranda");
  return response.json();
}

export function HomeSummary() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ summary: MonthSummary; today: string } | "error">();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const { settings } = await read("/api/settings", signal);
      const today = getTodayInTimezone(settings.timezone);
      const ym = today.slice(0, 7);
      const summary = await read(`/api/summary/month?ym=${ym}`, signal);
      if (summary.ym !== ym) throw new Error("Bulan tidak sesuai");
      if (!signal.aborted) setResult({ summary, today });
    }
    load().catch(() => {
      if (!signal.aborted) setResult("error");
    });
    return () => controller.abort();
  }, [attempt]);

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
        onClick={() => { setResult(undefined); setAttempt(attempt + 1); }}
      >
        Coba lagi
      </button>
    </div>
  );

  return <Dashboard {...result} />;
}
