"use client";

import { useEffect, useState } from "react";
import { getTodayInTimezone } from "@/lib/format";
import { budgetSchema } from "./settings";
import { periodRange } from "./history";
import type { Money } from "@/components/transaction-row";
import type { MonthSummary } from "@/app/(app)/beranda/dashboard";

async function read(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Gagal memuat ringkasan");
  return response.json();
}

export type MonthTotal = { ym: string; amount: Money };
export type YearSummary = {
  y: string;
  currentMonth: string;
  months: MonthTotal[];
  totalExpenses: Money;
  categoryStyles?: MonthSummary["categoryStyles"];
  topCategories: MonthSummary["byCategory"];
  eligibleMonths: number;
  cheapestMonth: MonthTotal | null;
  mostExpensiveMonth: MonthTotal | null;
  totalAdjustments: Money | null;
  hasTransactions: boolean;
};

export function useMonthSummary(reportMonth?: string) {
  return useSummary<MonthSummary>("month", reportMonth);
}

export function useYearSummary(year: string | null) {
  return useSummary<YearSummary>("year", year);
}

function useSummary<T extends MonthSummary | YearSummary>(period: "month" | "year", selection?: string | null) {
  const [refreshing, setRefreshing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ summary: T; today: string; timezone: string; previous?: T } | "error">();

  useEffect(() => {
    if (selection === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const { settings } = await read("/api/settings", signal);
      const today = getTodayInTimezone(settings.timezone);
      const annual = period === "year";
      const length = annual ? 4 : 7;
      const current = today.slice(0, length);
      const selected = selection || current;
      if (selected > current) throw new Error("Periode belum dimulai");
      async function fetchPeriod(key: string): Promise<T> {
        const url = annual ? "/api/summary/year?y=" : "/api/summary/month?ym=";
        const data = await read(url + key, signal);
        if ((annual ? data.y : data.ym) !== key) throw new Error("Periode tidak sesuai");
        if (!annual && key === selected) {
          const { data: budget } = budgetSchema.safeParse(settings);
          if (budget) data.targets = { needs: budget.pctNeeds, fun: budget.pctFun, saving: budget.pctSaving };
        }
        return data;
      }
      const start = selected + (annual ? "-01-01" : "-01");
      const compare = selection !== undefined && start > "0001-01-01";
      const [summary, previous] = await Promise.all([
        fetchPeriod(selected),
        compare ? fetchPeriod(periodRange(period, start).previous.slice(0, length)) : undefined,
      ]);
      if (!signal.aborted) setResult({ summary, today, timezone: settings.timezone, previous });
    }
    load().catch(() => {
      if (!signal.aborted) setResult("error");
    }).finally(() => { if (!signal.aborted) setRefreshing(false); });
    return () => controller.abort();
  }, [attempt, period, selection]);

  function retry() {
    if (result === "error") setResult(undefined);
    else setRefreshing(true);
    setAttempt(previous => previous + 1);
  }

  return { result, retry, refreshing };
}
