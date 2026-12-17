import { Suspense } from "react";
import { History } from "./history";

export const metadata = { title: "Riwayat" };

export default function RiwayatPage() {
  return (
    <Suspense fallback={<p role="status">Memuat riwayat…</p>}>
      <History />
    </Suspense>
  );
}
