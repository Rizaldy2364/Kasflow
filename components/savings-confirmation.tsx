"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { formatRupiah } from "@/lib/format";
import { savingsPlan, type SavingsWarning } from "@/lib/savings";
import { ConfirmDialog } from "./confirm-dialog";
import { SavingsWarningIcon } from "./savings-warning-icon";

type Question = {
  warning: SavingsWarning;
  answer: (approval: string | null) => void;
};

function SavingsConfirmation({ warning, answer }: Question) {
  const { goals, required, remaining } = warning;
  const [ids, setIds] = useState(goals.length === 1 ? [goals[0].id] : []);
  const { changes, left } = savingsPlan(warning, ids);
  return <ConfirmDialog title="Gunakan dana target?" action="Gunakan dana"
    icon={<span className="savings-warning grid size-10 shrink-0 place-items-center rounded-full bg-(--goal-motor) text-(--goal-ink)"><SavingsWarningIcon /></span>}
    disabled={left > 0} cancel={() => answer(null)}
    confirm={() => answer(JSON.stringify({ remaining, changes }))}>
    <p>Tabungan bebas tidak cukup. Transaksi ini akan memakai <strong>{formatRupiah(BigInt(required))}</strong> dari target.</p>
    {goals.length > 1 && <p className="mt-2 text-text-secondary">Pilih target sesuai urutan dana yang ingin dipakai.</p>}
    <div className="my-3 grid max-h-[32dvh] gap-2 overflow-y-auto p-1">
      {goals.map(goal => {
        const change = changes.find(row => row.id === goal.id);
        return <button key={goal.id} type="button" aria-pressed={!!change} disabled={goals.length === 1 || (!change && !left)}
          onClick={() => setIds(change ? ids.filter(id => id !== goal.id) : [...ids, goal.id])}
          className="min-h-12 rounded-2xl border border-border px-3 py-2 text-left wrap-anywhere aria-pressed:border-text-primary aria-pressed:bg-warm">
          <span className="block font-semibold">{goal.name}</span>
          {change && <span className="block text-xs font-medium">Dipakai {formatRupiah(change.taken)}</span>}
          <span className="text-xs">{formatRupiah(goal.amount)}{change && <> → <strong>{formatRupiah(change.after)}</strong></>}</span>
        </button>;
      })}
    </div>
    <p aria-live="polite" className={left || BigInt(remaining) < 0 ? "text-danger" : "text-text-secondary"}>
      {left ? "Masih perlu " + formatRupiah(left) + " dari target lain." : "Sisa tabungan setelah transaksi " + formatRupiah(BigInt(remaining))}
    </p>
  </ConfirmDialog>;
}

export function useSavingsConfirmation() {
  const [question, setQuestion] = useState<Question>();
  async function submit(url: string, options: RequestInit) {
    const headers = new Headers(options.headers);
    while (true) {
      const response = await fetch(url, { ...options, headers });
      if (response.status !== 409) return response;
      const { warning } = await response.clone().json();
      if (!warning) return response;
      const approval = await new Promise<string | null>(resolve => {
        setQuestion({ warning, answer: value => { setQuestion(undefined); resolve(value); } });
      });
      if (!approval) return null;
      headers.set("X-Savings-Approval", approval);
    }
  }
  return { submit, dialog: question && createPortal(<SavingsConfirmation {...question} />, document.body) };
}
