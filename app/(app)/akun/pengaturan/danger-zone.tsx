"use client";

import { reveal } from "@/components/use-reveals";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Pending, Toast } from "@/components/motion";
import { SignOutButton } from "@/components/sign-out-button";
import { matchesEmail } from "@/lib/account-email";

type Counts = { expenses: number; incomes: number; adjustments: number; transfers: number };
const destructive = "min-h-11 rounded-full bg-danger/5 px-5 text-sm font-semibold text-danger hover:underline disabled:opacity-60";
const row = "danger-row flex flex-col justify-between gap-3 py-5 last:pb-0 sm:flex-row sm:items-center sm:gap-6";

export function DangerZone({ email, dirty, onExit }: { email: string; dirty: boolean; onExit: () => void }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"data" | "account">();
  const [counts, setCounts] = useState<Counts>();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const dismiss = useCallback(() => setSuccess(false), []);

  async function review() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/data", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (![data.expenses, data.incomes, data.adjustments, data.transfers].every(Number.isSafeInteger)) throw new Error();
      setCounts(data);
      setDialog("data");
    } catch {
      setError("Jumlah catatan gagal dimuat. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const account = dialog === "account";
  const valid = matchesEmail(typed, email);

  return (
    <section ref={reveal} data-reveal className="danger-zone" aria-labelledby="danger-title">
      <h2 id="danger-title" className="text-lg font-semibold tracking-tight">Zona bahaya</h2>
      <div className="divide-y divide-border text-[13px] leading-5 text-text-secondary [&_button]:shrink-0">
        <div ref={reveal} data-reveal="row" className={row}>
          <div>
            <h3 className="mb-1 text-sm font-semibold text-text-primary">Keluar</h3>
            <p>Akhiri sesi di perangkat ini. Semua catatan tetap tersimpan.</p>
          </div>
          <SignOutButton dirty={dirty} onExit={onExit} />
        </div>
        <div ref={reveal} data-reveal="row" className={row}>
          <div>
            <h3 className="mb-1 text-sm font-semibold text-text-primary">Hapus data akun</h3>
            <p>Hapus semua pengeluaran, pemasukan dan penyesuaian saldo. Akun tetap ada.</p>
          </div>
          <button type="button" className={destructive} aria-disabled={loading} onClick={() => !loading && review()}>
            {loading ? <Pending>Menghitung</Pending> : error && !dialog ? "Coba lagi" : "Hapus data akun"}
          </button>
        </div>
        <div ref={reveal} data-reveal="row" className={row}>
          <div>
            <h3 className="mb-1 text-sm font-semibold text-text-primary">Hapus akun</h3>
            <p>Hapus akun dan seluruh datanya secara permanen, lalu keluar dari semua perangkat.</p>
          </div>
          <button type="button" className={destructive} disabled={!email || loading}
            onClick={() => { setTyped(""); setError(""); setDialog("account"); }}>Hapus akun</button>
        </div>
      </div>
      {error && !dialog && <p role="alert" className="mt-2 text-sm">{error}</p>}
      {dialog && <ConfirmDialog title={account ? "Hapus akun?" : "Hapus data akun?"}
        action={account ? "Hapus akun" : "Hapus data akun"} hold={account ? {
          account: true,
          request: () => fetch("/api/account", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: typed }),
          }),
          message: "Akun dihapus",
          done: () => { onExit(); window.location.replace("/login?akun=dihapus"); },
        } : {
          request: () => fetch("/api/data", { method: "DELETE" }),
          message: "Data akun dihapus",
          done: () => { setDialog(undefined); setSuccess(true); router.refresh(); },
        }} danger disabled={account && !valid}
        cancel={() => { setDialog(undefined); setError(""); }}>
        {account ? <>
          <p>Akun, foto, seluruh catatan, kategori, pengaturan, tautan login dan sesi akan dihapus. Tindakan ini tidak bisa dibatalkan.</p>
          <label className="mt-4 block">Ketik email akun untuk mengonfirmasi
            <strong className="mt-1 block wrap-anywhere">{email}</strong>
            <input type="email" autoComplete="off" spellCheck={false} value={typed}
              className="mt-3 min-h-12 w-full rounded-xl border border-border bg-bg px-3 text-base"
              onChange={e => setTyped(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} />
          </label>
          {typed && !valid && <p className="mt-2">Email belum sesuai.</p>}
        </> : counts && <>
          <p>Semua catatan berikut akan dihapus permanen.</p>
          <dl className="my-4 divide-y divide-border border-y border-border">
            {([["Pengeluaran", counts.expenses], ["Pemasukan", counts.incomes], ["Penyesuaian saldo", counts.adjustments], ["Pindah dana", counts.transfers]] as const).filter(([title, n]) => title !== "Pindah dana" || n > 0).map(([title, count]) => (
              <div key={title} className="flex justify-between gap-2 py-2"><dt>{title}</dt><dd className="font-display font-bold">{count}</dd></div>
            ))}
          </dl>
          <p>Akun, foto, kategori dan pengaturan tetap tersimpan. Tindakan ini tidak bisa dibatalkan.</p>
        </>}
      </ConfirmDialog>}
      {success && <Toast dismiss={dismiss}>Data akun dihapus. Saldo kembali ke saldo awal.</Toast>}
    </section>
  );
}
