"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatDots, getTodayInTimezone } from "@/lib/format";
import { rupiahAmountSchema } from "@/lib/transaction-validation";

type ExpenseType = "needs" | "fun";
type Category = { id: number; name: string; defaultType: ExpenseType };

export function formatInput(text: string) {
  const digits = text.replaceAll(".", "");
  if (!digits) return "";
  if (!/^\d{1,16}$/.test(digits)) return null;
  return formatDots(BigInt(digits));
}

export function ExpenseForm() {
  const router = useRouter();
  const amountInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number>();
  const [categoryError, setCategoryError] = useState(false);
  const [type, setType] = useState<ExpenseType>("needs");
  const [date, setDate] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed" | "saving" | "retry">("loading");

  const ready = status === "ready" || status === "retry";

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const [list, profile] = await Promise.all([
        fetch("/api/categories", { signal, cache: "no-store" }),
        fetch("/api/settings", { signal, cache: "no-store" }),
      ]);
      if (!list.ok || !profile.ok) throw new Error();
      const [{ categories }, { settings }] = await Promise.all([list.json(), profile.json()]);
      if (signal.aborted) return;
      setDate(getTodayInTimezone(settings.timezone));
      setCategories(categories);
      setStatus("ready");
    }
    load().catch(() => {
      if (!signal.aborted) setStatus("failed");
    });
    return () => controller.abort();
  }, [attempt]);

  function editAmount(input: HTMLInputElement) {
    const next = formatInput(input.value);
    if (next === null) {
      setAmountError("Masukkan rupiah bulat, maksimal 16 digit.");
      return;
    }
    const remaining = input.value.slice(input.selectionStart ?? input.value.length).replaceAll(".", "").length;
    setAmount(next);
    setAmountError("");
    // Keep the caret next to the edited digit when a thousands separator moves.
    let caret = next.length;
    for (let n = remaining; n > 0 && caret > 0;) {
      if (next[--caret] !== ".") n--;
    }
    input.value = next;
    input.setSelectionRange(caret, caret);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready || !date) return;
    if (amountError) {
      amountInput.current?.focus();
      return;
    }
    const value = Number(amount.replaceAll(".", ""));
    if (!rupiahAmountSchema.safeParse(value).success) {
      setAmountError(value > 0 ? "Nominal terlalu besar." : "Nominal harus lebih dari Rp 0.");
      amountInput.current?.focus();
      return;
    }
    if (!categoryId) {
      setCategoryError(true);
      event.currentTarget.querySelector<HTMLInputElement>('input[name="category"]')?.focus();
      return;
    }
    const note = String(new FormData(event.currentTarget).get("note") ?? "").trim();
    submitting.current = true;
    setStatus("saving");
    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value, categoryId, type, spentOn: date, note: note || null }),
      });
      if (response.status !== 201) throw new Error();
      router.replace("/beranda");
    } catch {
      submitting.current = false;
      setStatus("retry");
    }
  }

  const saving = status === "saving";
  const fontSize = `min(44px, ${Math.min(14, 155 / (amount.length + 3))}cqw)`;

  return (
    <div className="grid min-h-dvh grid-cols-1 md:place-items-center md:py-8">
      <form onSubmit={save}
        className="mx-auto flex w-full min-w-0 flex-col gap-5 px-5 pt-3 text-sm md:max-w-[480px] md:rounded-[32px] md:border md:border-border md:bg-surface md:px-7 md:pt-5">
        <header className="flex items-center gap-3">
          <Link href="/beranda" aria-label="Kembali ke Beranda" className="-ml-2 grid size-11 place-items-center rounded-full hover:bg-border">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12H4m7-7-7 7 7 7" />
            </svg>
          </Link>
          <h1 className="text-lg font-semibold tracking-tight">Catat pengeluaran</h1>
        </header>

        <div>
          <label className="@container -mx-2 block cursor-text rounded-[32px] border border-hero-border bg-hero-bg px-6 py-5 text-[13px] text-[#a8a8b0] focus-within:ring-2 focus-within:ring-text-secondary focus-within:ring-offset-2 focus-within:ring-offset-bg md:mx-0">
            Nominal
            <span style={{ fontSize }} className="mt-1 flex min-h-14 items-center gap-2 font-display leading-tight font-bold tracking-tight text-white">
              <span aria-hidden="true">Rp</span>
              <input ref={amountInput} autoFocus inputMode="numeric" autoComplete="off" aria-required="true"
                onPaste={event => {
                  const text = event.clipboardData.getData("text");
                  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(text)) {
                    event.preventDefault();
                    setAmountError("Tempel nominal bulat seperti 15000 atau 15.000.");
                  }
                }}
                value={amount} onChange={e => editAmount(e.currentTarget)}
                placeholder="0" disabled={saving}
                aria-invalid={!!amountError} aria-describedby={amountError ? "amount-error" : undefined}
                className="min-h-11 w-full min-w-0 tracking-tight outline-none placeholder:text-[#a8a8b0]" />
            </span>
          </label>
          {amountError && <p id="amount-error" role="alert" className="mt-2 text-sm font-medium">{amountError}</p>}
        </div>

        {status === "loading" && <p role="status">Memuat kategori dan tanggal…</p>}
        {status === "failed" && (
          <div role="alert">
            <p>Kategori dan tanggal gagal dimuat.</p>
            <button type="button" className="min-h-11 font-semibold underline hover:text-text-secondary"
              onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Coba lagi</button>
          </div>
        )}
        <fieldset disabled={saving} className="min-w-0">
          <legend className="mb-2 text-[15px] font-semibold">Kategori</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map(category => (
              <label key={category.id} className="relative max-w-full cursor-pointer">
                <input className="peer sr-only" type="radio" name="category" value={category.id}
                  checked={categoryId === category.id}
                  onChange={() => { setCategoryError(false); setCategoryId(category.id); setType(category.defaultType); }} />
                <span className="grid min-h-11 place-items-center rounded-full border border-border px-3.5 py-2 text-center text-[13px] font-medium wrap-anywhere hover:border-text-primary peer-checked:border-text-primary peer-checked:bg-text-primary peer-checked:text-bg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text-primary">
                  {category.name}
                </span>
              </label>
            ))}
            {ready && !categories.length && <p>Belum ada kategori aktif.</p>}
          </div>
          {categoryError && <p role="alert" className="mt-2">Pilih kategori pengeluaran.</p>}
        </fieldset>

        <fieldset disabled={saving}>
          <legend className="mb-2 text-[15px] font-semibold">Tipe</legend>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-border p-1">
            {(["needs", "fun"] as const).map(value => (
              <label key={value} className="relative cursor-pointer">
                <input type="radio" name="type" className="peer sr-only" value={value}
                  checked={type === value} onChange={() => setType(value)} />
                <span className="flex min-h-11 items-center justify-center gap-2 rounded-full text-[13px] font-medium hover:underline peer-checked:bg-surface peer-checked:font-bold peer-focus-visible:outline-2">
                  <span className={`size-2 rounded-[2px] ${value === "fun" ? "bg-accent" : "bg-text-primary"}`} />
                  {value === "fun" ? "Hiburan" : "Kepentingan"}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 text-[15px] font-semibold">
          Tanggal
          <input type="date" required value={date} onChange={e => setDate(e.target.value)} disabled={!ready}
            className="min-h-11 min-w-0 max-w-full cursor-pointer rounded-xl px-2 font-display text-base hover:bg-border dark:scheme-dark" />
        </label>
        <label className="text-[15px] font-semibold">
          Catatan <span className="text-[13px] font-normal text-text-secondary">(opsional)</span>
          <input name="note" placeholder="Tulis catatan" disabled={saving}
            className="block min-h-11 w-full border-b border-border text-base font-normal outline-none placeholder:text-text-secondary hover:border-text-secondary focus:border-text-primary focus:ring-1 focus:ring-text-primary" />
        </label>

        <div className="sticky bottom-0 mt-auto bg-bg pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] md:static md:bg-surface md:pb-6">
          {status === "retry" && <p role="alert" className="mb-2">Pengeluaran gagal disimpan. Periksa koneksi lalu coba lagi.</p>}
          <button type="submit" disabled={!ready || !categories.length}
            className="min-h-13 w-full rounded-full bg-accent text-[15px] font-bold text-black hover:brightness-110 disabled:opacity-60">
            {saving ? "Menyimpan…" : status === "retry" ? "Coba lagi" : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}
