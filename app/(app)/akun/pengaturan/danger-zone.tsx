"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Pending, stagger, Toast } from "@/components/motion";
import { SignOutButton } from "@/components/sign-out-button";
import { matchesEmail } from "@/lib/account-email";

type Counts = { expenses: number; incomes: number; adjustments: number };
const destructive = "min-h-11 rounded-full border border-danger px-5 text-sm font-semibold hover:bg-danger/10 disabled:opacity-60";
const row = "flex flex-col items-start justify-between gap-3 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-6";

export function DangerZone({ email, dirty, onExit }: { email: string; dirty: boolean; onExit: () => void }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"data" | "account">();
  const [counts, setCounts] = useState<Counts>();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const dismiss = useCallback(() => setSuccess(false), []);
  const sending = useRef(false);

  async function review() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/data", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (![data.expenses, data.incomes, data.adjustments].every(Number.isSafeInteger)) throw new Error();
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
  async function remove() {
    if (sending.current || !account || !valid) return;
    sending.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: typed }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? "Terlalu banyak percobaan. Tunggu satu menit." : "Penghapusan gagal. Coba lagi.");
        return;
      }
      onExit();
      window.location.replace("/login?akun=dihapus");
    } catch {
      setError("Penghapusan gagal. Periksa koneksi dan coba lagi.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <section {...stagger(3)} aria-labelledby="danger-title">
      <h2 id="danger-title" className="mt-4 mb-3 text-lg font-semibold tracking-tight">Zona bahaya</h2>
      <div className="divide-y divide-border rounded-[28px] border border-border bg-surface p-5 text-[13px] leading-5 text-text-secondary md:p-6 [&_button]:shrink-0 [&_button]:text-text-primary">
        <div className={row}>
          <p>Akhiri sesi di perangkat ini. Semua catatan tetap tersimpan.</p>
          <SignOutButton dirty={dirty} onExit={onExit} />
        </div>
        <div className={row}>
          <p>Hapus semua pengeluaran, pemasukan dan penyesuaian saldo. Akun tetap ada.</p>
          <button type="button" className={destructive} aria-disabled={loading} onClick={() => !loading && review()}>
            {loading ? <Pending>Menghitung</Pending> : error && !dialog ? "Coba lagi" : "Hapus data akun"}
          </button>
        </div>
        <div className={row}>
          <p>Hapus akun dan seluruh datanya secara permanen, lalu keluar dari semua perangkat.</p>
          <button type="button" className={destructive} disabled={!email || loading}
            onClick={() => { setTyped(""); setError(""); setDialog("account"); }}>Hapus akun</button>
        </div>
      </div>
      {error && !dialog && <p role="alert" className="mt-2 text-sm">{error}</p>}
      {dialog && <ConfirmDialog title={account ? "Hapus akun?" : "Hapus data akun?"}
        action={error ? "Coba lagi" : "Hapus akun"} hold={account ? undefined : {
          request: () => fetch("/api/data", { method: "DELETE" }),
          message: "Data akun dihapus",
          done: () => { setDialog(undefined); setSuccess(true); router.refresh(); },
        }} danger disabled={account && !valid}
        pending={pending ? "Menghapus" : undefined} confirm={remove}
        cancel={() => { setDialog(undefined); setError(""); }}>
        {account ? <>
          <p>Akun, foto, seluruh catatan, kategori, pengaturan, tautan login dan sesi akan dihapus. Tindakan ini tidak bisa dibatalkan.</p>
          <label className="mt-4 block">Ketik email akun untuk mengonfirmasi
            <strong className="mt-1 block wrap-anywhere">{email}</strong>
            <input type="email" autoComplete="off" spellCheck={false} value={typed} disabled={pending}
              className="mt-3 min-h-12 w-full rounded-xl border border-border bg-bg px-3 text-base"
              onChange={e => setTyped(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} />
          </label>
          {typed && !valid && <p className="mt-2">Email belum sesuai.</p>}
        </> : counts && <>
          <p>Semua catatan berikut akan dihapus permanen.</p>
          <dl className="my-4 divide-y divide-border border-y border-border">
            {([["Pengeluaran", counts.expenses], ["Pemasukan", counts.incomes], ["Penyesuaian saldo", counts.adjustments]] as const).map(([title, count]) => (
              <div key={title} className="flex justify-between gap-2 py-2"><dt>{title}</dt><dd className="font-display font-bold">{count}</dd></div>
            ))}
          </dl>
          <p>Akun, foto, kategori dan pengaturan tetap tersimpan. Tindakan ini tidak bisa dibatalkan.</p>
        </>}
        {error && <p role="alert" className="mt-3">{error}</p>}
      </ConfirmDialog>}
      {success && <Toast dismiss={dismiss}>Data akun dihapus. Saldo kembali ke saldo awal.</Toast>}
    </section>
  );
}
