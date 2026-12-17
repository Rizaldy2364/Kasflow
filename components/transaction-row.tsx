import { formatRupiah, formatTransactionAmount, getDayNameIndo, incomeSources } from "@/lib/format";

export type Money = number | string;
export type Adjustment = { id: number; date: string; appTotal: Money; actualTotal: Money; delta: Money };
export type Editable = { id: number; date: string; amount: Money; note: string | null } & (
  | { kind: "income"; source: keyof typeof incomeSources }
  | { kind: "expense"; categoryId: number; name: string | null; type: "needs" | "fun" }
);
export type Transaction = Editable | (Adjustment & { kind: "adjustment"; amount: Money });

export function signed(amount: Money | bigint) {
  const n = BigInt(amount);
  return n ? formatTransactionAmount(n, n > 0 ? "income" : "expense") : "0";
}

export function transactionName(item: Transaction) {
  if (item.kind === "adjustment") return "Penyesuaian saldo";
  return item.note?.trim() || (item.kind === "income" ? incomeSources[item.source] : item.name ?? "Pengeluaran");
}

export function TransactionRow({ item, onEdit }: { item: Transaction; onEdit?: (row: Editable) => void }) {
  const income = item.kind === "income";
  const fun = item.kind === "expense" && item.type === "fun";
  const adjustment = item.kind === "adjustment";
  const label = income ? "Pemasukan" : fun ? "Hiburan" : "Kepentingan";
  const marker = adjustment ? "border-[1.5px] border-text-secondary" : income ? "bg-income" : fun ? "bg-accent" : "bg-text-primary";
  const row = (
    <>
      <span className={`size-2.5 shrink-0 rounded-[3px] ${marker}`} />
      <span className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
        <span className="block text-sm font-medium">{transactionName(item)}</span>
        <span className="block text-xs text-text-secondary">
          {adjustment
            ? `dari ${formatRupiah(BigInt(item.appTotal))} ke ${formatRupiah(BigInt(item.actualTotal))}`
            : `${label} · ${getDayNameIndo(item.date)}`}
        </span>
      </span>
      <span className={`ml-auto wrap-anywhere font-display text-[15px] font-semibold ${income ? "text-income" : ""}`}>
        {adjustment ? signed(item.delta) : formatTransactionAmount(BigInt(item.amount), item.kind)}
      </span>
    </>
  );
  const style = "flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-1 py-1.5";
  return onEdit && !adjustment ? (
    <li>
      <button type="button" className={`${style} w-full cursor-pointer text-left hover:bg-surface`} onClick={() => onEdit(item)}>
        {row}
      </button>
    </li>
  ) : <li className={style}>{row}</li>;
}
