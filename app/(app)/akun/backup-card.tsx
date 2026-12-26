"use client";

import { useCallback, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Pending, Toast, stagger } from "@/components/motion";
import { backupDate, maxBackupBytes, parseBackup, sizeError, type Backup } from "@/lib/backup";

const button = "min-h-12 rounded-full px-4 text-sm font-semibold hover:opacity-80 disabled:opacity-60";

export function BackupCard({ last, timezone, downloaded, restored }: {
  last: string | null; timezone: string; downloaded: (date: string) => void; restored: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const dismiss = useCallback(() => setSuccess(false), []);

  const opener = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [preview, setPreview] = useState<{ file: File; backup: Backup }>();

  async function inspect(file: File) {
    setFileError("");
    setSuccess(false);
    if (file.size > maxBackupBytes) return setFileError(sizeError);
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const parsed = parseBackup(text);
      if ("error" in parsed) setFileError(parsed.error);
      else {
        opener.current?.focus();
        setPreview({ file, backup: parsed.backup });
      }
    } catch {
      setFileError("File tidak dapat dibaca. Pilih file cadangan JSON.");
    } finally {
      setReading(false);
    }
  }

  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess(false);
    try {
      const response = await fetch("/api/backup", { cache: "no-store" });
      if (!response.ok) {
        setError((await response.json()).error || "Cadangan gagal diunduh.");
        return;
      }
      const name = response.headers.get("Content-Disposition")?.match(/"(kashflow-cadangan-[\d-]+\.json)"/)?.[1];
      const date = response.headers.get("X-Backup-At");
      if (!name || !date) throw new Error();
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(await response.blob());
      anchor.download = name;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
      downloaded(date);
      setSuccess(true);
    } catch {
      setError("Cadangan gagal diunduh. Periksa koneksi Anda.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="flex items-center gap-3">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-11 shrink-0 rounded-full bg-warm p-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M3 4h18v5H3zM5 9v11h14V9m-10 4h6" />
      </svg>
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Cadangan data</h2>
        <p className="mt-1 text-[13px] leading-5 text-text-secondary">Cadangan terakhir: {last ? backupDate(last, timezone) : "Belum ada"}</p>
      </div>
    </div>
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
    <div className="mt-5 grid items-center gap-3 sm:grid-cols-2">
      <button type="button" disabled={busy} onClick={download} className={button + " bg-text-primary text-bg"}>
        {busy ? <Pending>Mengunduh</Pending> : error ? "Coba lagi" : "Unduh cadangan"}
      </button>
      <input ref={picker} hidden type="file" accept=".json,application/json" aria-label="File cadangan"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void inspect(file);
        }} />
      <button ref={opener} type="button" aria-disabled={busy || reading} onClick={() => !busy && !reading && picker.current?.click()}
        className={"grid min-h-20 place-content-center rounded-2xl border border-dashed px-3 text-sm font-semibold hover:border-text-primary hover:bg-bg " +
          (dragging ? "border-text-primary bg-warm ring-2 ring-text-primary" : "border-border")}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !busy && !reading) void inspect(file);
        }}>
        {reading ? <Pending>Memeriksa file</Pending> : dragging ? "Lepaskan file di sini" : "Pulihkan dari file"}
        <span className="pointer-events-none mt-1 text-xs font-normal text-text-secondary">
          <span className="hidden lg:inline">Seret file ke sini atau pilih </span>JSON hingga 4 MB
        </span>
      </button>
      {fileError && <p role="alert" className="col-span-full text-sm">{fileError}</p>}
    </div>
    <p className="mt-3 text-xs text-text-secondary">Foto profil tidak disertakan</p>
    {preview && <ConfirmDialog title="Pulihkan cadangan?" action="Pulihkan" cancel={() => setPreview(undefined)}
      hold={{
        restore: true, message: "Berhasil dipulihkan",
        request: () => fetch("/api/backup/restore", {
          method: "POST", body: preview.file, headers: { "Content-Type": "application/json" },
        }),
        done: () => { setPreview(undefined); restored(); },
      }}>
      <div {...stagger(0)}>
        <p className="text-text-secondary">{backupDate(preview.backup.createdAt, timezone)}</p>
        <dl className="my-4 divide-y divide-border rounded-2xl bg-bg px-4 py-1">
          {([["Pengeluaran", "expenses"], ["Pemasukan", "incomes"], ["Penyesuaian", "adjustments"], ["Pindah dana", "transfers"], ["Kategori", "categories"]] as const)
            .map(([label, key]) => <div key={key} className="flex justify-between gap-2 py-2">
              <dt>{label}</dt><dd className="font-display font-bold">{preview.backup.data[key].length}</dd>
            </div>)}
        </dl>
        <p className="font-semibold">Semua data akun saat ini akan ditimpa. Tindakan ini tidak bisa dibatalkan.</p>
        <p className="mt-2 text-text-secondary">Sebaiknya unduh cadangan dulu. Foto profil dan akses masuk tetap sama.</p>
      </div>
    </ConfirmDialog>}
    {success && <Toast dismiss={dismiss}>Cadangan berhasil diunduh.</Toast>}
  </>;
}
