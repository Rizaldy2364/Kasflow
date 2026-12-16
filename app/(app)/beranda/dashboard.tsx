import Link from "next/link";
import { formatRupiah, formatTransactionAmount, getDayNameIndo } from "@/lib/format";
import { SpendingChart } from "./spending-chart";

const sources = { allowance: "Uang jajan", salary: "Gaji", bonus: "Bonus", other: "Lainnya" };

type Money = number | string;
type Transaction = {
  id: number;
  amount: Money;
  date: string;
  note: string | null;
} & (
  | { kind: "income"; source: keyof typeof sources }
  | { kind: "expense"; name: string | null; type: "needs" | "fun" }
);

export type MonthSummary = {
  ym: string;
  totalMoney: Money;
  monthBalance: Money;
  totalIncomes: Money;
  totalExpenses: Money;
  byType: { needsPct: number; funPct: number };
  byDay: { date: string; amount: Money }[];
  mostExpensiveWeekday: { day: string } | null;
  recentTransactions: Transaction[];
};

function Hero({ data }: { data: MonthSummary }) {
  const { needsPct, funPct } = data.byType;
  const total = formatRupiah(BigInt(data.totalMoney));
  return (
    <section className="@container -mx-2 md:mx-0 md:px-7 rounded-[32px] border border-hero-border bg-hero-bg px-[22px] pt-[26px] pb-[22px] text-xs text-[#a8a8b0]">
      <h2 className="text-[13px]">Total uang yang dimiliki</h2>
      <p className="mt-1.5 mb-4 font-display leading-[1.1] font-bold tracking-[-0.034em] text-white"
        style={{ fontSize: `min(44px, ${Math.min(14, 174 / total.length)}cqw)` }}>
        {total}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <p>Saldo bulan ini
          <strong className="mt-0.5 block font-display text-lg font-semibold text-white">
            {formatRupiah(BigInt(data.monthBalance))}
          </strong>
        </p>
        <Link href="/sesuaikan" className="grid min-h-11 place-items-center rounded-full border px-[18px] font-medium text-white border-[#a8a8b0] hover:bg-white hover:text-black">
          Sesuaikan
        </Link>
      </div>
      <div aria-hidden="true" className="mt-5 mb-2 flex h-2.5 overflow-hidden rounded-full bg-[#2a2a2f]">
        <span className="bg-white" style={{ width: needsPct + "%" }} />
        <span className="bg-accent" style={{ width: funPct + "%" }} />
      </div>
      <div className="flex justify-between">
        <span><b className="font-medium text-white">Kepentingan</b> {needsPct}%</span>
        <span><b className="font-medium text-white">Hiburan</b> {funPct}%</span>
      </div>
      <div className="mt-5 flex flex-wrap gap-y-2 border-t border-[#2a2a2f] pt-4">
        <p className="grow basis-1/2">Pemasukan
          <span className="mt-0.5 block font-display text-lg font-semibold text-[#3ddc97]">
            {BigInt(data.totalIncomes) ? formatTransactionAmount(BigInt(data.totalIncomes), "income") : formatRupiah(0)}
          </span>
        </p>
        <p className="grow basis-1/2">Pengeluaran
          <span className="mt-0.5 block font-display text-lg font-semibold text-white">
            {BigInt(data.totalExpenses) ? formatTransactionAmount(BigInt(data.totalExpenses), "expense") : formatRupiah(0)}
          </span>
        </p>
      </div>
    </section>
  );
}

function TransactionRow({ item }: { item: Transaction }) {
  const income = item.kind === "income";
  const fun = !income && item.type === "fun";
  const label = income ? "Pemasukan" : fun ? "Hiburan" : "Kepentingan";
  const name = item.note?.trim() || (income ? sources[item.source] : item.name ?? label);
  return (
    <li className="flex min-h-[52px] flex-wrap items-center gap-x-3.5 gap-y-1 py-1.5">
      <span className={`size-2.5 shrink-0 rounded-[3px] ${income ? "bg-income" : fun ? "bg-accent" : "bg-text-primary"}`} />
      <div className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-text-secondary">{label} · {getDayNameIndo(item.date)}</p>
      </div>
      <span className={`ml-auto wrap-anywhere font-display text-[15px] font-semibold ${income ? "text-income" : ""}`}>
        {formatTransactionAmount(BigInt(item.amount), item.kind)}
      </span>
    </li>
  );
}

export function Dashboard({ summary, today }: { summary: MonthSummary; today: string }) {
  const month = new Intl.DateTimeFormat("id-ID", {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(summary.ym + "-01T00:00:00Z"));
  const transactions = summary.recentTransactions;
  return (
    <>
      <time dateTime={summary.ym} className="absolute top-6 right-5 text-[13px] text-text-secondary lg:top-12 lg:right-6 lg:text-sm xl:right-10">{month}</time>
      <div className="-mt-3.5 lg:mt-0 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
        <div className="grid content-start gap-6 xl:gap-8">
          <Hero data={summary} />
          <SpendingChart summary={summary} today={today} />
        </div>
        <section className="flex flex-col rounded-[32px] bg-surface px-5 pt-4 pb-5 md:p-6 xl:p-8 dark:border dark:border-border">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="text-[15px] font-semibold">Transaksi terakhir</h2>
            {transactions.length > 0 && (
              <Link className="grid min-h-11 place-items-center text-[13px] text-text-secondary hover:text-text-primary hover:underline" href="/riwayat">Lihat semua</Link>
            )}
          </div>
          {transactions.length ? (
            <ul className="divide-y divide-border">
              {transactions.slice(0, 5).map(item => <TransactionRow key={item.kind + item.id} item={item} />)}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
              <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="text-text-secondary">
                <path d="M10 42V6l7 4 7-4 7 4 7-4v36l-7-4-7 4-7-4Z" />
                <path d="M17 19h14m-14 8h8" strokeLinecap="round" />
              </svg>
              <p className="max-w-64 text-balance text-sm text-text-secondary">Catat transaksi pertama bulan ini.</p>
              <Link href="/catat" className="grid min-h-11 place-items-center rounded-full bg-accent px-6 text-sm font-semibold text-black hover:brightness-110">Catat</Link>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
