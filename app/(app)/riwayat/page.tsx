import { RouteSkeleton } from "@/components/loading";
import { Suspense } from "react";
import { History } from "./history";

export const metadata = { title: "Riwayat" };

export default function RiwayatPage() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <History />
    </Suspense>
  );
}
