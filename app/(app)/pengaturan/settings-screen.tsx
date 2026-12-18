"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RupiahField, useRupiah } from "@/components/entry-form";
import { BackupCard } from "../akun/backup-card";
import { ProfileCard } from "../akun/profile-card";
import { Pending, Toast, stagger } from "@/components/motion";
import { DangerZone } from "../akun/pengaturan/danger-zone";
import { AccountContext } from "@/components/app-navigation";
import { calcBalanceDelta } from "@/lib/finance";
import { formatDots, formatRupiah, getTodayInTimezone } from "@/lib/format";
import { budgetSchema, settingsSchema, type Settings } from "@/lib/settings";
import { Sections } from "./sections";
import { Timezone } from "./timezone";
import { BudgetFields, parseBudget, percentages, type Budget } from "./budget";
import { useLeaveWarning } from "./use-leave-warning";

function Failure({ label, retry }: { label: string; retry: () => void }) {
  return <div role="alert" className="p-4 text-sm">
    <p>{label} gagal dimuat.</p>
    <button type="button" className="min-h-11 font-semibold underline hover:opacity-70" onClick={retry}>Coba lagi</button>
  </div>;
}

function parts(data: Partial<Settings>) {
  const { openingBalance, timezone, carryOver } = settingsSchema.shape;
  return {
    budget: budgetSchema.safeParse(data).data,
    balance: openingBalance.safeParse(data.openingBalance).data,
    zone: timezone.safeParse(data.timezone).data,
    carry: carryOver.safeParse(data.carryOver).data,
  };
}

type Parts = Partial<ReturnType<typeof parts>>;
const hint = "mt-2 text-[13px] leading-5 text-text-secondary";

async function read(path: string, signal?: AbortSignal) {
  const response = await fetch(path, { cache: "no-store", signal });
  if (!response.ok) throw new Error();
  return response.json();
}

export function SettingsScreen({ preferences = false }: { preferences?: boolean }) {
  const router = useRouter();
  const profile = useContext(AccountContext);
  const [saved, setSaved] = useState<Parts>();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [budget, setBudget] = useState<Budget>(["", "", ""]);
  const [carry, setCarry] = useState(false);
  const [zone, setZone] = useState("");
  const opening = useRupiah();
  const { setAmount, setAmountError } = opening;
  const [busy, setBusy] = useState<"checking" | "saving">();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ old: bigint; next: bigint }>();
  const [toast, setToast] = useState(false);
  const dismiss = useCallback(() => setToast(false), []);
  const saving = useRef(false);
  const saveButton = useRef<HTMLButtonElement>(null);

  const reset = useCallback((data: Parts) => {
    if (data.budget) setBudget(percentages(data.budget));
    if (data.zone) setZone(data.zone);
    if (data.carry !== undefined) setCarry(data.carry);
    if (data.balance !== undefined) {
      setAmount((data.balance < 0 ? "-" : "") + formatDots(data.balance));
      setAmountError("");
    }
    setError("");
  }, [setAmount, setAmountError]);

  const request = useRef<AbortController | null>(null);
  const load = useCallback((previous?: Parts) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    read("/api/settings", signal).then(({ settings, lastBackupAt }) => {
      if (signal.aborted) return;
      setLastBackup(lastBackupAt ?? null);
      const next: Parts = parts(settings);
      // A retry fills missing fields only, preserving edits in the other sections.
      if (previous) {
        for (const key of Object.keys(previous) as (keyof Parts)[]) {
          if (previous[key] !== undefined) delete next[key];
        }
      }
      reset(next);
      setSaved({ ...previous, ...next });
    }).catch(() => {
      if (!signal.aborted) setSaved(previous ?? parts({}));
    }).finally(() => {
      if (!signal.aborted) setRetrying(false);
    });
  }, [reset]);

  useEffect(() => {
    load();
    return () => request.current?.abort();
  }, [load]);

  function section(key: keyof Parts, label: string, content: React.ReactNode) {
    if (!saved || (retrying && saved[key] === undefined)) return undefined;
    if (saved[key] !== undefined) return content;
    return <Failure label={label} retry={() => {
      if (retrying) return;
      setRetrying(true);
      load(saved);
    }} />;
  }

  const changedBudget = !!saved?.budget && budget.join("/") !== percentages(saved.budget).join("/");
  const changedBalance = saved?.balance !== undefined && opening.value !== saved.balance;
  const changedZone = saved?.zone !== undefined && zone !== saved.zone;
  const changedCarry = saved?.carry !== undefined && carry !== saved.carry;
  const dirty = preferences ? changedZone || changedCarry : changedBudget || changedBalance;
  const { destination, stay, onExit, navigate } = useLeaveWarning(dirty, !!busy);
  const canSave = dirty && !busy && !retrying && (!changedBudget || budgetSchema.safeParse(parseBudget(budget)).success)
    && (!changedBalance || settingsSchema.shape.openingBalance.safeParse(opening.value).success)
    && (!changedZone || settingsSchema.shape.timezone.safeParse(zone).success);

  async function submit(confirmed = false) {
    if (!saved || saving.current || !canSave) return;
    saving.current = true;
    setError("");
    setToast(false);
    try {
      const check = !confirmed && changedBalance;
      setBusy(check ? "checking" : "saving");
      const { settings: latest } = await read("/api/settings");
      const changes = {
        ...(changedBudget && parseBudget(budget)),
        ...(changedBalance && { openingBalance: opening.value }),
        ...(changedZone && { timezone: zone }),
        ...(changedCarry && { carryOver: carry }),
      };
      const payload = settingsSchema.parse({ ...latest, ...changes });
      if (check) {
        const ym = getTodayInTimezone(payload.timezone).slice(0, 7);
        const { totalMoney } = await read("/api/summary/month?ym=" + ym);
        const old = BigInt(totalMoney);
        const delta = calcBalanceDelta(BigInt(latest.openingBalance), BigInt(payload.openingBalance));
        setPreview({ old, next: old + delta });
        return;
      }
      const response = await fetch("/api/settings", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error || "Pengaturan gagal disimpan.");
        return;
      }
      const updated = parts(body.settings);
      setSaved(updated);
      reset(updated);
      setToast(true);
      router.refresh();
    } catch {
      setError("Pengaturan gagal disimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      if (confirmed) setPreview(undefined);
      saving.current = false;
      setBusy(undefined);
    }
  }

  return (
    <form data-motion={preferences ? "backward" : "forward"} className={"[&_button]:scroll-mb-44 [&_input]:scroll-mb-44 " + (preferences ? "mx-auto max-w-xl" : "")} onSubmit={e => { e.preventDefault(); void submit(); }}>
      <header className="mb-6 flex min-h-11 flex-wrap items-center gap-2">
        {preferences && <button type="button" aria-label="Kembali ke Akun" onClick={() => navigate("/akun")}
          className="grid size-11 place-items-center rounded-full bg-surface hover:bg-border">
          <svg aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 4l-7 7 7 7" /></svg>
        </button>}
        <h1 className="text-[min(1.875rem,11vw)] leading-tight font-bold tracking-tight">{preferences ? "Pengaturan" : "Akun"}</h1>
        {dirty && <span className="ml-auto text-xs font-medium text-text-secondary">Belum disimpan</span>}
      </header>
      <fieldset disabled={!!busy} className="min-w-0">
        <Sections preferences={preferences}
          backup={saved && (saved.zone
            ? <BackupCard last={lastBackup} timezone={saved.zone} downloaded={setLastBackup}
                restored={() => { setSaved(undefined); load(); router.refresh(); }} />
            : <Failure label="Cadangan" retry={() => load(saved)} />)}
          profile={profile ? <ProfileCard name={profile.name} email={profile.email} openSettings={() => navigate("/akun/pengaturan")} />
            : <Failure label="Profil" retry={() => router.refresh()} />}
          budget={section("budget", "Anggaran", <BudgetFields values={budget} change={setBudget} />)}
          balance={section("balance", "Saldo awal", <>
            <RupiahField field={opening} label="Saldo awal" opening disabled={!!busy} />
            {!opening.amountError && !Number.isSafeInteger(opening.value) && (
              <p role="alert" className={hint}>Masukkan saldo awal berupa rupiah bulat dalam batas aman.</p>
            )}
          </>)}
          carry={section("carry", "Bawa sisa saldo", <>
            <button type="button" role="switch" aria-checked={carry} onClick={() => setCarry(!carry)}
              className="flex min-h-12 w-full items-center justify-between gap-4 rounded-xl text-left text-sm font-medium hover:bg-bg">
              Bawa sisa saldo ke bulan berikutnya
              <span aria-hidden="true" className="carry-switch max-lg:order-first flex h-7 w-12 shrink-0 items-center rounded-full bg-border p-1"
                style={{ backgroundColor: carry ? "var(--income)" : undefined }}>
                <span className="size-5 rounded-full bg-white shadow-sm" style={{ transform: carry ? "translateX(20px)" : "none" }} />
              </span>
            </button>
            <p className={hint}>Pilihan ini hanya memengaruhi Saldo bulan ini. Total uang yang dimiliki tetap sama.</p>
          </>)}
          zone={section("zone", "Zona waktu", <Timezone value={zone} change={setZone} />)}
          danger={<DangerZone email={profile?.email ?? ""} dirty={dirty} onExit={onExit} />}
          actions={<div className="stagger" style={stagger(preferences ? 2 : 3).style}>
            {error && <p role="alert" className="mb-3 text-sm">{error}</p>}
            <div className="flex gap-3 lg:justify-end">
              <button type="button" disabled={!dirty || !!busy} onClick={() => saved && reset(saved)}
                className="min-h-12 flex-1 rounded-full border border-border text-sm font-semibold hover:border-text-primary disabled:opacity-50 lg:max-w-40">Batal</button>
              <button ref={saveButton} type="submit" disabled={!canSave}
                className="min-h-12 flex-1 rounded-full bg-accent px-4 text-sm font-bold text-black hover:brightness-110 disabled:opacity-50 lg:max-w-48">
                {busy ? <Pending>{busy === "saving" ? "Menyimpan" : "Memeriksa"}</Pending> : error ? "Coba lagi" : "Simpan"}
              </button>
            </div>
          </div>}
        />
      </fieldset>
      {preview && (
        <ConfirmDialog title="Ubah saldo awal?" action="Simpan" confirm={() => submit(true)}
          pending={busy ? "Menyimpan" : undefined} cancel={() => { setPreview(undefined); requestAnimationFrame(() => saveButton.current?.focus()); }}>
          <dl className="space-y-2">
            <div className="flex flex-wrap justify-between gap-2">
              <dt>Total lama</dt><dd className="font-display text-base font-semibold wrap-anywhere">{formatRupiah(preview.old)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt>Total baru</dt><dd className="font-display text-base font-semibold wrap-anywhere">{formatRupiah(preview.next)}</dd>
            </div>
          </dl>
        </ConfirmDialog>
      )}
      {destination && (
        <ConfirmDialog title="Tinggalkan halaman ini?" action="Tinggalkan" cancel={stay}
          confirm={() => { if (saved) reset(saved); stay(); destination(); }}>
          Perubahan yang belum disimpan akan hilang.
        </ConfirmDialog>
      )}
      {toast && <Toast dismiss={dismiss}>Pengaturan tersimpan.</Toast>}
    </form>
  );
}
