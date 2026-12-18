"use client";

import { useRouter } from "next/navigation";

// Keep the built-in recovery actions with keyboard-visible, 44px targets.
export default function ErrorPage() {
  const router = useRouter();
  return (
    <main className="m-auto w-full max-w-[325px] px-7 py-8">
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3ZM12 9v4m0 4h.01" />
      </svg>
      <h1 className="mt-5 mb-3 text-2xl font-medium tracking-tight">Halaman gagal dimuat</h1>
      <p role="alert" className="mb-5 text-sm">Muat ulang halaman atau kembali ke halaman sebelumnya.</p>
      <div className="flex flex-wrap gap-2 text-sm font-medium">
        <button type="button" className="min-h-11 rounded-md bg-text-primary px-3 text-bg hover:underline"
          onClick={() => location.reload()}>Muat ulang</button>
        <button type="button" className="min-h-11 rounded-md border border-control px-3 hover:underline"
          onClick={() => history.length > 1 ? router.back() : router.push("/")}>Kembali</button>
      </div>
    </main>
  );
}
