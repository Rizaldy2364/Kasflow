import { expenseLabels } from "@/lib/expense-types";
import type { ExpenseType } from "@/lib/finance";
import { expenseTone, EntryIcon } from "./spending";
import { reveal } from "@/components/use-reveals";
import { useLayoutEffect, useRef } from "react";
import { duration } from "./motion";
import { formatRupiah, formatDateIndo, formatTransactionAmount, getDayNameIndo, incomeSources } from "@/lib/format";

export type Money = number | string;
export type Adjustment = { id: number; date: string; appTotal: Money; actualTotal: Money; delta: Money };
export type Editable = { id: number; date: string; amount: Money; note: string | null } & (
  | { kind: "income"; source: keyof typeof incomeSources }
  | { kind: "expense"; categoryId: number; icon?: string | null; name: string | null; type: ExpenseType }
);
export type Transaction = Editable | (Adjustment & { kind: "adjustment"; amount: Money });

export type Transfer = { kind: "transfer"; id: number; date: string; amount: Money; note: string | null; from: ExpenseType; to: ExpenseType };
export type HistoryItem = Transaction | Transfer;

export function signed(amount: Money | bigint) {
  const n = BigInt(amount);
  return n ? formatTransactionAmount(n, n > 0 ? "income" : "expense") : "0";
}

export function transactionName(item: HistoryItem) {
  if (item.kind === "transfer") return "Pindah dana: " + expenseLabels[item.from] + " ke " + expenseLabels[item.to];
  if (item.kind === "adjustment") return "Penyesuaian saldo";
  return item.note?.trim() || (item.kind === "income" ? incomeSources[item.source] : item.name ?? "Pengeluaran");
}

export function TransactionRow({ item, onEdit, showDate, index = 0 }: { index?: number; showDate?: boolean; item: HistoryItem; onEdit?: (row: HistoryItem) => void }) {
  const element = useRef<HTMLLIElement>(null);
  const previous = useRef<number>(null);
  useLayoutEffect(() => reveal(element.current), []);
  useLayoutEffect(() => {
    const node = element.current!;
    const top = node.offsetTop;
    if (previous.current !== null && previous.current > top && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.animate([{ transform: "translateY(" + (previous.current - top) + "px)" }, { transform: "none" }],
        { duration: duration(node, "--page"), easing: "ease-out" });
    }
    previous.current = top;
  }, [item, index]);
  const income = item.kind === "income";
  const type = item.kind === "expense" ? item.type : undefined;
  const adjustment = item.kind === "adjustment";
  const label = type ? expenseLabels[type] : "Pemasukan";
  const icon = item.kind === "expense" ? item.icon : item.kind;
  const row = (
    <>
      <EntryIcon icon={icon} tone={income ? "incoming" : expenseTone(type)} />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block text-[15px] font-semibold">{transactionName(item)}</span>
        <span className="mt-0.5 block text-xs text-text-secondary">
          {item.kind === "transfer" ? [formatDateIndo(item.date), item.note].filter(Boolean).join(" · ") : adjustment
            ? formatDateIndo(item.date)
            : `${label} · ${getDayNameIndo(item.date)}${showDate ? ' · ' + formatDateIndo(item.date) : ''}`}
        </span>
      </span>
      <span className={`ml-auto max-w-[46%] wrap-anywhere font-display text-[15px] font-semibold ${income ? "text-income" : ""}`}>
        {item.kind === "transfer" ? formatRupiah(BigInt(item.amount)) : adjustment ? signed(item.delta) : formatTransactionAmount(BigInt(item.amount), item.kind)}
      </span>
    </>
  );
  const style = "flex min-h-[72px] items-center gap-3.5 py-3";
  return onEdit ? (
    <li ref={element} data-row={item.kind + item.id} data-reveal="row">
      <button type="button" className={`${style} w-full cursor-pointer text-left hover:bg-warm focus-visible:outline-offset-0!`} onClick={() => onEdit(item)}>
        {row}
      </button>
    </li>
  ) : <li ref={element} data-row={item.kind + item.id} data-reveal="row" className={style}>{row}</li>;
}
