import { Suspense } from "react";
import { EntrySkeleton } from "@/components/loading";
import { TransactionForm } from "./transaction-form";

export const metadata = { title: "Catat transaksi" };

export default function CatatPage({ searchParams }: PageProps<"/catat">) {
  return (
    <Suspense fallback={<EntrySkeleton />}>
      <CatatForm searchParams={searchParams} />
    </Suspense>
  );
}

async function CatatForm({ searchParams }: Pick<PageProps<"/catat">, "searchParams">) {
  const { jenis } = await searchParams;
  const initial = jenis === "income" ? "income" : "expense";
  return <TransactionForm key={initial} initial={initial} />;
}
