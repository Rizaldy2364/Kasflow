"use client";

import { useEffect, useState } from "react";
import { getTodayInTimezone } from "@/lib/format";
import type { MonthSummary } from "@/app/(app)/beranda/dashboard";

async function read(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Gagal memuat Beranda");
  return response.json();
}

export function useMonthSummary(historyMonth?: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ summary: MonthSummary; today: string } | "error">();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const { settings } = await read("/api/settings", signal);
      const today = getTodayInTimezone(settings.timezone);
      const ym = historyMonth || today.slice(0, 7);
      const summary = await read(`/api/summary/month?ym=${ym}${historyMonth === undefined ? "" : "&history=1"}`, signal);
      if (summary.ym !== ym) throw new Error("Bulan tidak sesuai");
      if (!signal.aborted) setResult({ summary, today });
    }
    load().catch(() => {
      if (!signal.aborted) setResult("error");
    });
    return () => controller.abort();
  }, [attempt, historyMonth]);

  function retry() {
    setResult(undefined);
    setAttempt(previous => previous + 1);
  }

  return { result, retry };
}
