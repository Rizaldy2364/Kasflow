"use client";

import { expenseTypes, expenseLabels, type ExpenseType } from "@/lib/expense-types";
import { expenseTone, expenseColors, EntryIcon } from "@/components/spending";
import { reveal } from "@/components/use-reveals";
import { Pending, Skeleton, leave } from "@/components/motion";
import { DeleteEntryButton, EntryForm, RupiahField, useRupiah } from "@/components/entry-form";
import type { Transaction } from "@/components/transaction-row";
import { useRouter } from "next/navigation";
import { useSavingsConfirmation } from "@/components/savings-confirmation";
import { useEffect, useRef, useState } from "react";
import { getTodayInTimezone, incomeSources } from "@/lib/format";
import { incomeSourceSchema, rupiahAmountSchema } from "@/lib/transaction-validation";

type Category = { id: number; name: string; defaultType: ExpenseType; icon?: string | null };

const sources = incomeSourceSchema.options.map(id => ({ id, name: incomeSources[id], icon: id === "other" ? "income" : id }));

function isOther(option: Category | typeof sources[number]) {
  return "defaultType" in option ? option.name.trim().toLowerCase() === "lainnya" : option.id === "other";
}

function Segment({ name, value, checked, onChange, children }: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="relative cursor-pointer">
      <input type="radio" className="peer sr-only" name={name} value={value} checked={checked} onChange={onChange} />
      <span className="flex min-h-11 items-center justify-center gap-2 rounded-full text-[13px] font-medium hover:underline peer-checked:font-bold peer-focus-visible:outline-2">
        {children}
      </span>
    </label>
  );
}

type EditOptions = {
  item: Transaction;
  onCancel: () => void;
  onSaved: () => void;
  onDelete: () => void;
};

export function TransactionForm({ edit, initial = "expense" }: { edit?: EditOptions; initial?: "expense" | "income" }) {
  const item = edit?.item;
  const expense = item?.kind === "expense" ? item : undefined;
  const router = useRouter();
  const adjustment = item?.kind === "adjustment";
  const [negative, setNegative] = useState(adjustment && BigInt(item.delta) < 0);
  const field = useRupiah(adjustment ? String(item.delta).replace(/^-/, "") : item?.amount);
  const { amountInput, amountError, setAmountError } = field;
  const submitting = useRef(false);
  const savings = useSavingsConfirmation();
  const [kind, setKind] = useState<Transaction["kind"]>(item?.kind ?? initial);
  const income = kind === "income";
  const [source, setSource] = useState<keyof typeof incomeSources | undefined>(item?.kind === "income" ? item.source : undefined);
  const [categories, setCategories] = useState<Category[] | "failed">();
  const [categoryId, setCategoryId] = useState<number | undefined>(expense?.categoryId);
  const [notes, setNotes] = useState({
    expense: expense?.note ?? "",
    income: item?.kind === "income" ? item.note ?? "" : "",
  });
  const [choiceError, setChoiceError] = useState(false);
  const [type, setType] = useState<ExpenseType>(expense?.type ?? "needs");
  const [date, setDate] = useState(item?.date ?? "");
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed" | "saving" | "retry">(adjustment ? "ready" : "loading");

  const options = income ? sources : Array.isArray(categories) ? categories : [];
  const choice = income ? source : categoryId;
  const custom = options.some(option => option.id === choice && isOther(option));
  const ready = (status === "ready" || status === "retry") && (adjustment || options.length > 0);
  const failed = status === "failed" || (!income && categories === "failed");

  useEffect(() => {
    if (adjustment) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function read(url: string) {
      const response = await fetch(url, { signal, cache: "no-store" });
      if (!response.ok) throw new Error();
      return response.json();
    }
    read("/api/categories").then(data => {
      if (signal.aborted) return;
      const list: Category[] = data.categories;
      if (expense && !list.some(c => c.id === expense.categoryId)) {
        list.push({ id: expense.categoryId, name: expense.name ?? "Diarsipkan", defaultType: expense.type });
      }
      setCategories(list);
    }).catch(() => {
      if (!signal.aborted) setCategories("failed");
    });
    read("/api/settings").then(({ settings }) => {
      if (signal.aborted) return;
      const today = getTodayInTimezone(settings.timezone);
      setDate(previous => previous || today);
      setStatus("ready");
    }).catch(() => {
      if (!signal.aborted) setStatus("failed");
    });
    return () => controller.abort();
  }, [attempt, expense, adjustment]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready || !date) return;
    if (amountError) {
      amountInput.current?.focus();
      return;
    }
    const value = field.value ?? 0;
    if (!rupiahAmountSchema.safeParse(value).success) {
      setAmountError(value > 0 ? "Nominal terlalu besar." : "Nominal harus lebih dari Rp 0.");
      amountInput.current?.focus();
      return;
    }
    if (!adjustment && !choice) {
      setChoiceError(true);
      event.currentTarget.querySelector<HTMLInputElement>('input[name="choice"]')?.focus();
      return;
    }
    const form = event.currentTarget;
    const note = kind === "adjustment" ? "" : notes[kind].trim();
    submitting.current = true;
    setStatus("saving");
    try {
      const details = income ? { source, receivedOn: date } : {
        categoryId: expense?.categoryId === categoryId ? undefined : categoryId, type, spentOn: date,
      };
      const path = adjustment ? "/api/balance/adjust" : income ? "/api/incomes" : "/api/expenses";
      const response = await savings.submit(item ? path + "/" + item.id : path, {
        method: item ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adjustment ? { delta: negative ? -value : value, adjustedOn: date } : { amount: value, ...details, note: note || null }),
      });
      if (!response) {
        submitting.current = false;
        setStatus("ready");
        return;
      }
      if (!response.ok) throw new Error();
      if (edit) edit.onSaved();
      else {
        await leave(form);
        router.replace("/beranda");
      }
    } catch {
      submitting.current = false;
      setStatus("retry");
    }
  }

  const saving = status === "saving";
  const noteField = kind !== "adjustment" && (
    <label className={custom ? "entry-line text-[15px] font-semibold motion-safe:animate-[page-enter_var(--enter)_var(--ease-incoming)]" : edit ? "text-[15px] font-semibold" : "entry-line"}>
      {custom ? (income ? "Uang dari mana?" : "Uang untuk apa?") : "Catatan"}{" "}
      <span className="text-[13px] font-normal text-text-secondary">(opsional)</span>
      <input name="note" value={notes[kind]} onChange={event => setNotes({ ...notes, [kind]: event.target.value })}
        placeholder={custom ? (income ? "Misalnya, hasil jual buku" : "Misalnya, servis sepeda") : "Tulis catatan"}
        disabled={saving}
        className={edit && !custom ? "block min-h-11 w-full border-b border-border text-base font-normal outline-none placeholder:text-text-secondary hover:border-text-secondary focus:border-text-primary focus:ring-1 focus:ring-text-primary" : "placeholder:text-text-secondary"} />
    </label>
  );
  return (
    <>
    {savings.dialog}
    <EntryForm onBack={edit?.onCancel} onSubmit={save} disabled={!ready} income={income}
      submitLabel={saving ? <Pending>Menyimpan</Pending> : status === "retry" ? "Coba lagi" : "Simpan"}
      error={status === "retry" ? (adjustment ? "Penyesuaian" : income ? "Pemasukan" : "Pengeluaran") + " gagal disimpan. Periksa koneksi lalu coba lagi." : undefined}
      header={edit ? (
        <>
          <h2 className="flex-1 text-base font-semibold">Ubah {adjustment ? "penyesuaian" : income ? "pemasukan" : "pengeluaran"}</h2>
          <DeleteEntryButton onClick={edit.onDelete} disabled={saving} />
        </>
      ) : (
        <>
          <h1 className="sr-only">Catat transaksi</h1>
          <fieldset disabled={saving} className="entry-kind radio-track grid min-w-0 flex-1 grid-cols-2 rounded-full bg-warm p-1">
            <legend className="sr-only">Jenis transaksi</legend>
            {(["expense", "income"] as const).map(value => (
              <Segment key={value} name="kind" value={value} checked={kind === value}
                onChange={() => {
                  setKind(value);
                  setChoiceError(false);
                  if (status === "retry") setStatus("ready");
                }}>
                {value === "income" ? "Pemasukan" : "Pengeluaran"}
              </Segment>
            ))}
          </fieldset>
        </>
      )}
    >
      <RupiahField prominent={!edit} field={field} label={adjustment ? "Selisih" : "Nominal"} income={income} disabled={saving} />

      {adjustment ? (
        <fieldset disabled={saving} className="radio-track grid grid-cols-2 rounded-full bg-border p-1">
          <legend className="sr-only">Arah penyesuaian</legend>
          <Segment name="sign" value="plus" checked={!negative} onChange={() => setNegative(false)}>+ Bertambah</Segment>
          <Segment name="sign" value="minus" checked={negative} onChange={() => setNegative(true)}>− Berkurang</Segment>
        </fieldset>
      ) : (
        <>
          {failed && (
            <div role="alert">
              <p>{status === "failed" ? "Tanggal gagal dimuat." : "Kategori gagal dimuat."}</p>
              <button type="button" className="min-h-11 font-semibold underline hover:text-text-secondary"
                onClick={() => { setCategories(undefined); setStatus("loading"); setAttempt(attempt + 1); }}>Coba lagi</button>
            </div>
          )}
          <fieldset disabled={saving} className="min-w-0" aria-describedby={choiceError ? "choice-error" : undefined}>
            <legend className="mb-2 text-[15px] font-semibold">{income ? "Sumber" : "Kategori"}</legend>
            <div className={!edit ? "grid grid-cols-2 gap-2" : income ? "grid grid-cols-2 gap-2 md:grid-cols-[1.3fr_1fr_1fr_1fr]" : "grid grid-cols-2 gap-2 md:grid-cols-3"}>
              {!income && !categories && !failed && Array.from({ length: 6 }, (_, i) =>
                <Skeleton key={i} className={edit ? "h-11 rounded-full" : "h-12 rounded-2xl"} />)}
              {options.map(option => (
                <label key={option.id} ref={edit ? undefined : reveal} data-reveal={edit ? undefined : "row"} className="relative max-w-full cursor-pointer">
                  <input className="peer sr-only" type="radio" name="choice" value={option.id}
                    checked={choice === option.id}
                    onChange={() => {
                      setChoiceError(false);
                      if ("defaultType" in option) {
                        setCategoryId(option.id);
                        setType(option.defaultType);
                      } else {
                        setSource(option.id);
                      }
                    }} />
                  <span className={!edit ? "entry-chip flex h-full min-h-12 items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 text-[13px] font-semibold wrap-anywhere peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2" : `grid min-h-11 place-items-center rounded-full border border-border px-1 py-1 text-center text-[13px] font-medium wrap-anywhere hover:border-text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text-primary ${income ? "md:px-2 peer-checked:border-income peer-checked:bg-income peer-checked:text-white dark:peer-checked:text-black" : "peer-checked:border-text-primary peer-checked:bg-text-primary peer-checked:text-bg"}`}>
                    {!edit && <EntryIcon icon={option.icon} tone={income ? "incoming" : "defaultType" in option ? expenseTone(option.defaultType) : ""} />}
                    {isOther(option) ? "Isi sendiri" : option.name}
                  </span>
                </label>
              ))}
              {!income && Array.isArray(categories) && !categories.length && <p>Belum ada kategori aktif.</p>}
            </div>
            {choiceError && <p id="choice-error" role="alert" className="mt-2">{income ? "Pilih sumber pemasukan." : "Pilih kategori pengeluaran."}</p>}
          </fieldset>

          {custom && noteField}
          {!income && (
            <fieldset disabled={saving}>
              <legend className="mb-2 text-[15px] font-semibold">Tipe</legend>
              <div className="expense-types radio-track grid grid-cols-3 rounded-full bg-border p-1">
                {expenseTypes.map(value => (
                  <Segment key={value} name="type" value={value} checked={type === value} onChange={() => setType(value)}>
                    <span className={`size-2 rounded-[2px] ${expenseColors[value]}`} />
                    {expenseLabels[value]}
                  </Segment>
                ))}
              </div>
            </fieldset>
          )}

        </>
      )}
      <label className={edit ? "flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 text-[15px] font-semibold" : "entry-line"}>
        Tanggal
        <input type="date" required value={date} onChange={e => setDate(e.target.value)} disabled={!ready}
          className={edit ? "min-h-11 min-w-0 max-w-full cursor-pointer disabled:empty:opacity-60 rounded-xl px-2 font-display text-base hover:bg-border dark:scheme-dark" : "cursor-pointer dark:scheme-dark"} />
      </label>
      {!custom && noteField}
    </EntryForm>
    </>
  );
}
