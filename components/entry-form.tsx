"use client";

import { useRouter } from "next/navigation";
import { leave } from "./motion";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { formatDots } from "@/lib/format";

export function formatInput(text: string, signed = false): string | null {
  if (signed && text.startsWith("-")) {
    const magnitude = formatInput(text.slice(1));
    return magnitude === null ? null : "-" + magnitude;
  }
  const digits = text.replaceAll(".", "");
  if (!digits) return "";
  if (!/^\d{1,16}$/.test(digits)) return null;
  return formatDots(BigInt(digits));
}

export function useRupiah(initial?: number | string) {
  const amountInput = useRef<HTMLInputElement>(null);
  const [amount, setAmount] = useState(() => initial == null ? "" : (BigInt(initial) < 0 ? "-" : "") + formatDots(BigInt(initial)));
  const [amountError, setAmountError] = useState("");
  const value = amount === "" || amount === "-" || amountError ? null : Number(amount.replaceAll(".", ""));
  return { amountInput, amount, setAmount, amountError, setAmountError, value };
}

export function RupiahField({ field, label, income = false, disabled, opening = false }: {
  opening?: boolean;
  field: ReturnType<typeof useRupiah>;
  label: string;
  income?: boolean;
  disabled: boolean;
}) {
  const { amountInput, amount, setAmount, amountError, setAmountError } = field;
  function editAmount(input: HTMLInputElement) {
    const next = formatInput(input.value, opening);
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

  const fontSize = `min(${opening ? 26 : 44}px, ${Math.min(14, 155 / (amount.length + 3))}cqw)`;

  return (
    <div>
      <label className={opening ? "@container block rounded-2xl border border-border px-4 py-3 text-[13px] text-text-secondary focus-within:ring-2 focus-within:ring-text-primary" : "@container -mx-2 block cursor-text rounded-[32px] border border-hero-border bg-hero-bg px-6 py-5 text-[13px] text-[#a8a8b0] focus-within:ring-2 focus-within:ring-text-secondary focus-within:ring-offset-2 focus-within:ring-offset-bg md:mx-0"}>
        {label}
        <span style={{ fontSize }} className={`mt-1 flex min-h-14 items-center gap-2 font-display leading-tight font-bold tracking-tight ${opening ? "text-text-primary" : income ? "text-[#3ddc97]" : "text-white"}`}>
          <span className="shrink-0" aria-hidden="true">Rp</span>
          <input ref={amountInput} autoFocus={!opening} inputMode={opening ? "text" : "numeric"} autoComplete="off" aria-required="true"
            onPaste={event => {
              const pasted = event.clipboardData.getData("text");
              const text = opening ? pasted.replace(/^-/, "") : pasted;
              if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(text)) {
                event.preventDefault();
                setAmountError("Tempel nominal bulat seperti 15000 atau 15.000.");
              }
            }}
            value={amount} onChange={e => editAmount(e.currentTarget)}
            placeholder="0" disabled={disabled}
            aria-invalid={!!amountError} aria-describedby={amountError ? "amount-error" : undefined}
            className={"min-h-11 w-full min-w-0 tracking-tight outline-none " + (opening ? "placeholder:text-text-secondary" : "placeholder:text-[#a8a8b0]")} />
        </span>
      </label>
      {amountError && <p id="amount-error" role="alert" className="mt-2 text-sm font-medium">{amountError}</p>}
    </div>
  );
}

const backStyle = "-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-border";
const arrow = (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 12H4m7-7-7 7 7 7" />
  </svg>
);

export function EntryForm({ onBack, header, children, onSubmit, disabled, submitLabel, income = false, error }: {
  onBack?: () => void;
  header: React.ReactNode;
  children: React.ReactNode;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  disabled: boolean;
  submitLabel: React.ReactNode;
  income?: boolean;
  error?: string;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    const node = form.current!;
    return () => node.getAnimations().forEach(animation => animation.cancel());
  }, []);
  return (
    <div className="grid min-h-dvh grid-cols-1 md:place-items-center md:py-8">
      <form ref={form} onSubmit={onSubmit}
        className="entry-panel mx-auto flex w-full min-w-0 flex-col gap-5 px-5 pt-3 text-sm md:max-w-[480px] md:rounded-[32px] md:border md:border-border md:bg-surface md:px-7 md:pt-5">
        <header className="flex items-center gap-2">
          {onBack ? (
            <button type="button" onClick={onBack} className={backStyle} aria-label="Tutup formulir">{arrow}</button>
          ) : (
            <Link href="/beranda" onNavigate={event => {
              event.preventDefault();
              void leave(form.current).then(() => router.push("/beranda"));
            }} aria-label="Kembali ke Beranda" className={backStyle}>{arrow}</Link>
          )}
          {header}
        </header>
        {children}
        <div className="sticky bottom-0 mt-auto bg-bg pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] md:static md:bg-surface md:pb-6">
          {error && <p role="alert" className="mb-2">{error}</p>}
          <button type="submit" disabled={disabled}
            className={`min-h-13 w-full rounded-full text-[15px] font-bold hover:brightness-110 disabled:opacity-60 ${income ? "bg-income text-white dark:text-black" : "bg-accent text-black"}`}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
