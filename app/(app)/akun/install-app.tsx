"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Skeleton, Toast, stagger } from "@/components/motion";
import { installState, promptInstall, subscribeInstall } from "@/lib/install";

const steps = [
  { path: "M12 15V2m-4 4 4-4 4 4M7 10H4v12h16V10h-3", label: "Ketuk Bagikan di Safari." },
  { path: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 12h10m-5-5v10", label: "Pilih Tambah ke Layar Utama, lalu ketuk Tambah." },
];

function SafariGuide() {
  return <ol className="mt-3 grid gap-3 rounded-2xl bg-bg p-4">
    {steps.map(({ path, label }, i) => (
      <li key={label} {...stagger(i)}>
        <div className="flex items-center gap-3 text-[13px] leading-5">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" className="shrink-0"
            fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} />
          </svg>
          {label}
        </div>
      </li>
    ))}
  </ol>;
}

const hints = {
  ios: "Buka Kashflow di Safari untuk menambahkannya ke Layar Utama.",
  unavailable: "Pemasangan belum tersedia di browser ini. Kashflow tetap bisa digunakan di sini.",
  failed: "Dialog pemasangan belum bisa dibuka. Silakan coba lagi nanti.",
  prompting: "Ikuti petunjuk pemasangan di browser.",
};

export function InstallApp({ loading }: { loading: boolean }) {
  const state = useSyncExternalStore(subscribeInstall, installState, () => null);
  const [toast, setToast] = useState(false);
  const dismiss = useCallback(() => setToast(false), []);
  useEffect(() => {
    const installed = () => setToast(true);
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, []);

  return <div className="mt-5 border-t border-border pt-4 text-sm">
    {loading || !state ? <Skeleton className="h-12 rounded-full" /> : (
      <div key={state} {...stagger(0)}>
        {state === "installed" ? (
          <p role="status" className="flex min-h-12 items-center gap-2 font-medium">
            <svg aria-hidden="true" className="text-income" width="20" height="20" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4 12 5 5L20 6" />
            </svg>
            Aplikasi sudah terpasang
          </p>
        ) : state === "ready" ? (
          <button type="button" onClick={promptInstall}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-border px-4 font-semibold hover:bg-bg">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
            </svg>
            Pasang Aplikasi
          </button>
        ) : <>
          <h3 className="font-semibold">Pasang aplikasi</h3>
          {state === "safari" ? <SafariGuide /> : <p className="mt-1 text-[13px] leading-5 text-text-secondary">{hints[state]}</p>}
        </>}
      </div>
    )}
    {toast && <Toast dismiss={dismiss}>Kashflow berhasil dipasang.</Toast>}
  </div>;
}
