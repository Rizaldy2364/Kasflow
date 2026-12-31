"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { LampuTema } from "@/components/lampu-tema";
import { createPortal } from "react-dom";
import { useModal, keepDialogFocus } from "@/components/dialog-focus";
import { DeleteEntryButton, RupiahField, useRupiah } from "@/components/entry-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { allocationPreview, freeSavings, goalIcons, goalProgress, goalVersion, targetChange, type Goal } from "@/lib/savings";
import { duration, Segments, Pending, Skeleton, Toast } from "@/components/motion";
import { SavingsWarningIcon } from "@/components/savings-warning-icon";
import type { Money } from "@/components/transaction-row";
import { reveal, revealCard } from "@/components/use-reveals";
import { formatDots, formatRupiah } from "@/lib/format";
import type { Funds } from "@/lib/funds";
import { monthLabel } from "@/lib/history";
import { GoalHistory } from "./goal-history";

type Summary = {
  total: Money;
  goals: Goal[];
  months: { ym: string; funds: Funds<Money> }[];
};

const card = "min-w-0 rounded-[28px] border border-border bg-surface p-5 md:p-6";
const wallet = "M4 6h15a2 2 0 0 1 2 2v11H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M21 10h-5a2 2 0 0 0 0 5h5M16 12.5h.1";

const styles = {
  shopping: { name: "Belanja", color: "var(--goal-phone)", icon: "M5 7h14l2 14H3L5 7Zm4 2V6a3 3 0 0 1 6 0v3" },
  wedding: { name: "Nikah", color: "var(--goal-shop)", icon: "M12 21 3.8 12.6C-1 6.7 6.2.2 12 6.4c5.8-6.2 13 .3 8.2 6.2Z" },
  home: { name: "Rumah", color: "var(--goal-motor)", icon: "M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9" },
  travel: { name: "Liburan", color: "var(--goal-laptop)", icon: "M4 7h16v13H4ZM9 7V4h6v3M8 7v13m8-13v13M7 20v2m10-2v2" },
  study: { name: "Pendidikan", color: "var(--goal-other)", icon: "M2 9l10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v7" },
  health: { name: "Kesehatan", color: "var(--goal-shop)", icon: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" },
  emergency: { name: "Darurat", color: "var(--goal-free)", icon: "M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8.5 12l2.5 2.5 5-5" },
  motor: { name: "Kendaraan", color: "var(--goal-motor)", icon: "M8 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 16l4-7h7l-4 7H5m14 0L15 5h-3M5 9h4" },
  laptop: { name: "Elektronik", color: "var(--goal-laptop)", icon: "M5 16V5h14v11M2 19l3-3h14l3 3H2Z" },
  shop: { name: "Usaha", color: "var(--goal-shop)", icon: "M4 11v10h16V11M3 8l2-5h14l2 5M3 8a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 21v-7h6v7" },
  phone: { name: "Ponsel", color: "var(--goal-phone)", icon: "M7 2h10v20H7ZM11 19h2" },
  other: { name: "Lainnya", color: "var(--goal-other)", icon: "M12 3l3 6 6 1-4.5 4.5 1 6L12 18l-5.5 2.5 1-6L3 10l6-1Z" },
};

function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>;
}

function Overview({ data, saved }: { data: Summary; saved: (data: Summary, message: string) => void }) {
  const [selected, select] = useState<number | null>(null);
  const [editing, edit] = useState<Goal | "new" | null>(null);
  const [removing, remove] = useState<Goal | null>(null);
  const [conflict, setConflict] = useState(false);
  const total = BigInt(data.total);
  const free = freeSavings(total, data.goals);
  const goals = data.goals.map(goal => {
    const style = styles[goal.icon as keyof typeof styles] ?? styles.other;
    return { ...goal, color: style.color, path: style.icon, percent: goalProgress(goal) };
  });
  const parts = [...goals, { id: 0, name: "Tabungan bebas", amount: free, color: "var(--goal-free)", path: wallet }];
  const current = parts.find(part => part.id === selected);
  const label = formatRupiah(BigInt(current?.amount ?? total));
  const toggle = (id: number) => select(selected === id ? null : id);
  let offset = 0;
  const arcs = free < 0 ? [] : parts.filter(part => part.amount > 0).map(part => {
    const share = Number(part.amount) / Number(total) * 100;
    const start = offset;
    offset += share;
    return { ...part, start, share };
  });
  const rounded = arcs.every(part => part.share >= 6);
  return <>
    <section {...revealCard} className={card}>
      <div className="savings-ring">
        <svg aria-hidden="true" viewBox="0 0 300 300" fill="none" strokeWidth="31" className="size-full -rotate-90">
          <circle cx="150" cy="150" r="122" stroke="var(--warm)" />
          {arcs.map((part, i) => (
            <circle key={part.id} cx="150" cy="150" r="122" pathLength="100"
              stroke={part.color} strokeLinecap={rounded ? "round" : "butt"} opacity={current && selected !== part.id ? .45 : 1}
              strokeDasharray={arcs.length === 1 ? undefined : (part.share - (rounded ? 5.5 : 0)) + " 100"}
              strokeDashoffset={-part.start - (rounded ? 2.75 : 0)}
              style={{ "--delay": Math.min(i, 7) * 35 + "ms" } as CSSProperties}
              className="cursor-pointer" onClick={() => toggle(part.id)} />
          ))}
        </svg>
        {arcs.map((part, i) => {
          if (part.share < 9) return null;
          const angle = arcs.length === 1 ? 0 : (part.start + part.share / 2) * Math.PI / 50;
          const style = { left: 50 + 40.67 * Math.sin(angle) + "%", top: 50 - 40.67 * Math.cos(angle) + "%",
            background: part.color, "--delay": Math.min(i, 7) * 35 + "ms" } as CSSProperties;
          return <button type="button" key={part.id} style={style} className="grid place-items-center"
            aria-label={part.name} aria-pressed={selected === part.id} onClick={() => toggle(part.id)}>
            <Icon path={part.path} />
          </button>;
        })}
        <div aria-live="polite" className="pointer-events-none absolute inset-[18%] grid content-center text-center">
          <span className="truncate text-sm font-medium text-text-secondary">{current?.name ?? "Total tabungan"}</span>
          <strong key={label} className="large-number fund-value mt-1 leading-tight tracking-tight wrap-anywhere"
            style={{ fontSize: "clamp(16px, " + Math.min(16, 131 / label.length) + "cqw, 52px)" }}>{label}</strong>
          {current ? <button className="pointer-events-auto min-h-11 text-xs underline" onClick={() => select(null)}>Lihat total</button>
            : <span className="mt-1 text-xs text-text-secondary">Semua bulan</span>}
        </div>
      </div>
      <div className="mt-4 border-t border-border pt-4 text-sm">
        {free < 0 ? <p className="savings-alert flex items-start gap-2 text-danger" role="alert"><SavingsWarningIcon />{goals.some(goal => goal.amount)
          ? "Alokasi melebihi saldo sebesar " + formatRupiah(-free) + ". Pilih Atur untuk mengurangi dana target."
          : "Pemakaian melebihi dana tabungan yang tersedia."}</p> :
          <div className="flex flex-wrap justify-between gap-2">Tabungan bebas<strong className="wrap-anywhere">{formatRupiah(free)}</strong></div>}
        {total === BigInt(0) && free === BigInt(0) && <p className="mt-2 text-text-secondary">Catat pemasukan atau pindahkan dana ke Tabungan untuk mulai mengisi target.</p>}
      </div>
    </section>
    <section {...revealCard} className={card}>
      <h2 className="text-lg font-semibold">Target menabung</h2>
      <p className="mt-1 text-sm text-text-secondary">{goals.length
        ? "Ketuk target untuk melihat saldonya. Pilih Atur untuk membagi dana."
        : "Belum ada target. Mulai dari satu hal yang ingin kamu beli atau wujudkan."}</p>
      {goals.map(item => (
        <div key={item.id} ref={reveal} data-reveal="row" className="relative mt-2">
          <button type="button" onClick={() => toggle(item.id)} aria-pressed={selected === item.id}
            className="flex w-full min-w-0 items-start gap-3 rounded-2xl p-3 text-left hover:bg-warm aria-pressed:bg-warm">
            <span className="grid size-11 shrink-0 place-items-center rounded-full text-(--goal-ink)" style={{ background: item.color }}>
              <Icon path={item.path} />
            </span>
            <span className="min-w-0 flex-1 wrap-anywhere">
              <span className="block pr-16 text-sm font-semibold">{item.name}</span>
              <span className="mt-1.5 block text-xs text-text-secondary">
                <RollingBalance initial={item.amount} value={item.amount} /> dari {formatRupiah(item.target)}
              </span>
              <span className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                  <span className="budget-fill block h-full">
                    <span className="block h-full origin-left rounded-full bg-text-primary motion-safe:transition-transform motion-safe:duration-500"
                      style={{ transform: "scaleX(" + item.amount / item.target + ")" }} />
                  </span>
                </span>
                <span key={item.percent} className="money-change shrink-0 text-xs font-medium tabular-nums">
                  {item.amount === item.target ? "Tercapai · " : ""}{item.percent}
                </span>
              </span>
            </span>
          </button>
          <button className="absolute right-3 top-0 flex min-h-11 min-w-11 items-center justify-end gap-1 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary"
            aria-label={"Atur dana " + item.name} onClick={() => edit(item)}>Atur
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </div>
      ))}
      <button className="mt-5 min-h-12 w-full rounded-full bg-accent font-semibold text-black" onClick={() => edit("new")}>Tambah target</button>
    </section>
    {editing && createPortal(<GoalDialog goal={editing === "new" ? undefined : editing} free={free} onDelete={remove}
      close={() => edit(null)} saved={(next, message) => { edit(null); select(null); saved(next, message); }} />, document.body)}
    {removing && createPortal(<ConfirmDialog title="Hapus target?" action="Hapus"
      cancel={() => { remove(null); setConflict(false); }}
      hold={{
        request: async () => {
          const response = await fetch("/api/savings/" + removing.id, {
            method: "DELETE", headers: { "If-Match": goalVersion(removing) },
          });
          setConflict(response.status === 409 || response.status === 404);
          return response;
        },
        done: () => {
          remove(null);
          edit(null);
          select(null);
          saved({ ...data, goals: data.goals.filter(item => item.id !== removing.id) },
            removing.amount ? "Target dihapus. Dana kembali ke tabungan bebas." : "Target dihapus.");
        },
      }}>
      <p className="font-semibold wrap-anywhere">{removing.name}</p>
      <p className="mt-2">{removing.amount > 0 && <><strong>{formatRupiah(removing.amount)}</strong> kembali ke tabungan bebas. </>}
        Total tabungan tetap sama dan riwayat tetap tersimpan.</p>
      {conflict && <p role="alert" className="mt-2 text-danger">Target sudah berubah. Muat ulang halaman.</p>}
    </ConfirmDialog>, document.body)}
  </>;
}

function RollingBalance({ initial, value }: { initial: number; value: number }) {
  const [frame, setFrame] = useState({ before: initial, after: value });
  if (frame.after !== value) setFrame({ before: frame.after, after: value });
  const before = formatDots(frame.before);
  const after = formatDots(value);
  return <strong className="inline-block max-w-full tabular-nums">
    <span className="sr-only">{formatRupiah(value)}</span>
    <span aria-hidden="true" className="inline-flex max-w-full flex-wrap whitespace-pre" data-roll={value < frame.before ? "down" : "up"}>
      {"Rp "}
      {Array.from(after, (digit, index) => {
        // Keep units, tens and hundreds aligned when a separator appears.
        const place = after.length - index;
        const old = before.at(-place);
        return <span key={place} className="relative overflow-hidden">
          <span key={digit} className={old !== digit ? "balance-reel block" : "block"}>
            {digit}
            {old !== digit && <span className="absolute inset-x-0">{old}</span>}
          </span>
        </span>;
      })}
    </span>
  </strong>;
}

function GoalDialog({ goal, free, close, saved, onDelete }: {
  onDelete: (goal: Goal) => void;
  goal?: Goal; free: bigint; close: () => void; saved: (data: Summary, message: string) => void;
}) {
  const dialog = useModal();
  const allocation = useRupiah();
  const target = useRupiah(goal?.target);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(goal?.icon ?? "other");
  const [mode, setMode] = useState<"funds" | "icon" | "target">("funds");
  const changingIcon = mode === "icon";
  const changingTarget = mode === "target";
  const field = changingTarget ? target : allocation;
  const [release, setRelease] = useState(!!goal?.amount && (free <= 0 || goal.amount === goal.target));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const amount = field.value ?? 0;
  const preview = goal && mode === "funds" ? allocationPreview(goal, free, release, amount) : null;
  const change = changingTarget && goal && amount > 0 && Number.isSafeInteger(amount) ? targetChange(goal, amount) : null;
  const limit = preview?.limit ?? Number.MAX_SAFE_INTEGER;
  const issue = amount > limit ? "Nominal maksimal " + formatRupiah(limit) + "." :
    field.amount && !field.amountError && !amount ? "Masukkan nominal lebih dari nol." : "";
  const valid = !busy && (changingIcon ? icon !== goal?.icon :
    !issue && amount > 0 && (changingTarget ? amount !== goal?.target : goal || name.trim()));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/savings", {
        method: "POST", headers: { "Content-Type": "application/json",
          ...(changingTarget && goal ? { "If-Match": goalVersion(goal) } : {}) },
        body: JSON.stringify(!goal ? { name, icon, target: amount } : changingTarget
          ? { id: goal.id, target: amount } : changingIcon
          ? { id: goal.id, icon } : { id: goal.id, previous: goal.amount, release, amount }),
      });
      const result = await response.json();
      if (!response.ok) return setError(result.error || "Gagal menyimpan. Coba lagi.");
      saved(result, changingTarget ? "Nominal tujuan diperbarui" : changingIcon ? "Ikon diperbarui" :
        goal ? "Alokasi diperbarui" : "Target dibuat. Pilih Atur untuk mengisinya.");
    } catch {
      setError("Status belum diketahui. Muat ulang untuk memeriksa tabungan.");
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} onKeyDown={keepDialogFocus} aria-labelledby="goal-title"
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-[28px] border border-border bg-surface p-5 text-text-primary backdrop:bg-black/50">
    <form onSubmit={submit} className="grid min-w-0 grid-cols-1 gap-5 [--entry-accent:var(--accent)]">
      <div className="flex items-center justify-between gap-2">
        <h2 id="goal-title" className="text-xl font-semibold wrap-anywhere">{goal?.name ?? "Tambah target"}</h2>
        {goal && mode === "funds" && <button type="button" disabled={busy} className="min-h-11 shrink-0 text-sm underline underline-offset-4"
          onClick={() => { setMode("icon"); setError(""); }}>Ubah ikon</button>}
      </div>
      {changingTarget && goal ? <p className="text-sm text-text-secondary wrap-anywhere">
        Tujuan saat ini {formatRupiah(goal.target)}. Sudah terkumpul {formatRupiah(goal.amount)}.
      </p> : goal && !changingIcon ? <>
        <p className="text-sm text-text-secondary wrap-anywhere">Terkumpul {formatRupiah(goal.amount)} dari {formatRupiah(goal.target)}</p>
        <Segments value={String(release)} label="Atur dana" className="grid grid-cols-2 rounded-full bg-warm p-[3px] [&>span]:inset-y-[3px]">
          {["Isi target", "Kembalikan"].map((label, i) => <button type="button" key={label} disabled={busy || (i === 1 && !goal.amount)}
            aria-pressed={release === !!i} onClick={() => { setRelease(!!i); setError(""); }}
            className="min-h-11 rounded-full text-sm font-semibold aria-pressed:text-bg disabled:opacity-50">{label}</button>)}
        </Segments>
        <p className="text-sm wrap-anywhere">{release ? "Dana kembali ke tabungan bebas. Total tabungan tetap sama." :
          goal.amount === goal.target ? "Target sudah tercapai." : limit ? "Bisa diisi hingga " + formatRupiah(limit) + "." : "Belum ada tabungan bebas untuk dialokasikan."}</p>
      </> : <>
        {!goal && <label className="text-sm">Nama target
          <input disabled={busy} required maxLength={40} placeholder="Misalnya, Motor impian" value={name}
            onChange={e => setName(e.target.value)} className="mt-2 block min-h-12 w-full rounded-2xl border border-border px-4 text-base" />
        </label>}
        <fieldset disabled={busy} className="@container min-w-0">
          <legend className="mb-2 text-sm">Ikon target</legend>
          <div className="grid grid-cols-3 gap-1 @min-[340px]:grid-cols-4">
            {goalIcons.map(key => <button key={key} type="button" aria-pressed={icon === key} onClick={() => setIcon(key)}
              className="grid min-h-16 justify-items-center gap-1 rounded-2xl py-2 text-xs text-text-secondary aria-pressed:bg-warm aria-pressed:font-semibold aria-pressed:text-text-primary aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-text-primary">
              <span className="grid size-9 place-items-center rounded-full text-(--goal-ink)" style={{ background: styles[key].color }}>
                <Icon path={styles[key].icon} />
              </span>
              {styles[key].name}
            </button>)}
          </div>
        </fieldset>
      </>}
      {!changingIcon && <RupiahField prominent field={field} disabled={busy || !limit}
        label={changingTarget ? "Nominal tujuan baru" : !goal ? "Nominal target" : release ? "Kembalikan ke tabungan bebas" : "Ambil dari tabungan bebas"} />}
      {change && goal && amount !== goal.target && <p aria-live="polite" className="savings-alert rounded-2xl bg-warm p-4 text-sm">
        {change.release > 0 ? <><strong>{formatRupiah(change.release)}</strong> akan kembali ke tabungan bebas. </> : null}
        Saldo target setelah disimpan <strong>{formatRupiah(change.balance)}</strong>.
      </p>}
      {!changingIcon && goal && preview?.after != null && <p aria-live="polite" aria-atomic="true" className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
        Saldo target setelah disimpan <RollingBalance initial={goal.amount} value={preview.after} />
      </p>}
      {(error || (!changingIcon && issue)) && <p role="alert" className="savings-alert flex items-start gap-2 text-sm text-danger">
        <SavingsWarningIcon />{error || issue}
      </p>}
      <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
        <button type="button" disabled={busy} onClick={() => {
          if (mode === "funds") return close();
          setMode("funds"); setError(""); setIcon(goal?.icon ?? "other");
          target.setAmount(formatDots(goal?.target ?? 0)); target.setAmountError("");
        }} className="min-h-12 rounded-full border border-border">Batal</button>
        <button disabled={!valid} className="min-h-12 rounded-full bg-accent text-black disabled:opacity-50">
          {busy ? <Pending>Menyimpan</Pending> : goal ? "Simpan" : "Buat target"}
        </button>
      </div>
      {goal && mode === "funds" && <div className="flex items-center gap-2 border-t border-border pt-2 text-sm">
        <button type="button" disabled={busy} className="min-h-11 font-semibold"
          onClick={() => { setMode("target"); setError(""); }}>Ubah nominal tujuan</button>
        <DeleteEntryButton disabled={busy} onClick={() => onDelete(goal)} />
      </div>}
    </form>
  </dialog>;
}

export function SavingsSkeleton() {
  return <div role="status" aria-label="Memuat tabungan" className="grid gap-5 lg:grid-cols-2">
    <div className={card}><div className="savings-ring grid place-items-center">
      <div className="grid size-[92%] place-items-center rounded-full border-[10cqw] border-warm"><Skeleton className="h-10 w-3/4" /></div>
    </div><Skeleton className="mt-8 h-5" /></div>
    <div className={card}><Skeleton className="mb-4 h-6 w-40" /><Skeleton className="h-10" />
      <Skeleton className="mt-5 h-12 rounded-full" /></div>
  </div>;
}

async function toggleMonth(event: MouseEvent<HTMLElement>) {
  const details = event.currentTarget.parentElement as HTMLDetailsElement;
  const body = details.querySelector("dl");
  if (!body || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();
  const panel = details.parentElement!;
  const running = panel.getAnimations({ subtree: true }).filter(animation => animation.id === "month-toggle");
  if (body.getAnimations().some(animation => animation.id === "month-toggle")) {
    running.forEach(animation => animation.reverse());
    return;
  }
  if (running.length) {
    running.forEach(animation => animation.finish());
    await Promise.allSettled(running.map(animation => animation.finished));
  }
  const closing = details.open;
  details.open = true;
  const height = body.offsetHeight;
  const options: KeyframeAnimationOptions = {
    id: "month-toggle",
    duration: duration(body, closing ? "--exit" : "--enter"),
    easing: getComputedStyle(body).getPropertyValue("--ease-incoming").trim(),
    direction: closing ? "reverse" : "normal",
  };
  // Move the following months and the card edge without scaling any text.
  const shift = "translateY(-" + height + "px)";
  const motion = body.animate([{ opacity: 0, transform: shift }, { opacity: 1, transform: "none" }], options);
  for (let row = details.nextElementSibling; row; row = row.nextElementSibling) {
    row.animate([{ transform: shift }, { transform: "none" }], options);
  }
  panel.querySelector(".month-surface")?.animate([
    { transform: "scaleY(" + (1 - height / panel.offsetHeight) + ")" }, { transform: "none" },
  ], options);
  await motion.finished.then(() => {
    if ((motion.playbackRate > 0) === closing) details.open = false;
  }, () => {});
}

export function Savings() {
  const [data, setData] = useState<Summary>();
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/savings", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const result: Summary = await response.json();
        if (!controller.signal.aborted) {
          setData(result);
          setFailed(false);
        }
      }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      setData(undefined);
    };
  }, [attempt]);

  const months = data?.months.filter(({ funds }) => {
    const { incoming, spent } = funds.categories.savings;
    return BigInt(incoming) !== BigInt(0) || BigInt(spent) !== BigInt(0);
  }) ?? [];
  return <div className="mx-auto max-w-5xl">
    <header className="mb-5 flex items-center gap-3">
      <Link href="/beranda" aria-label="Kembali ke Beranda" className="grid size-11 place-items-center rounded-full border border-border bg-surface">
        <Icon path="m15 5-7 7 7 7" />
      </Link>
      <h1 className="text-[min(2.5rem,10vw)] leading-tight tracking-tight">Tabungan</h1>
      <LampuTema />
    </header>
    {toast && createPortal(<Toast dismiss={() => setToast("")}>{toast}</Toast>, document.body)}
    {failed ? <div role="alert" className={card}>Tabungan gagal dimuat.
      <button className="ml-3 min-h-11 font-semibold underline" onClick={() => { setFailed(false); retry(n => n + 1); }}>Coba lagi</button>
    </div> : !data ? <SavingsSkeleton /> : (
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Overview data={data} saved={(next, message) => {
          setData(next); setToast(message); setRevision(value => value + 1);
        }} />
        <GoalHistory goals={data.goals} revision={revision} />
        <section {...revealCard} className="relative isolate min-w-0 p-5 md:p-6">
          <div aria-hidden="true" className="month-surface absolute inset-0 -z-10 origin-top rounded-[28px] border border-border bg-surface" />
          <h2 className="text-lg font-semibold">Tabungan per bulan</h2>
          <p className="mt-1 text-sm text-text-secondary">{months.length
            ? "Ketuk bulan untuk melihat dana masuk dan terpakai."
            : "Belum ada aktivitas tabungan."}</p>
          {months.map(({ ym, funds }) => {
            const row = funds.categories.savings;
            return <details ref={reveal} data-reveal="row" key={ym} className="mt-3 border-t border-border">
              <summary onClick={toggleMonth} className="flex min-h-14 cursor-pointer items-center justify-between gap-2 text-sm font-semibold">
                {monthLabel(ym)}<span className="text-right wrap-anywhere">{formatRupiah(BigInt(row.remaining))}</span>
              </summary>
              <div className="overflow-hidden">
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 pb-3 text-sm text-text-secondary [&>dd]:text-right [&>dd]:wrap-anywhere">
                  <dt>Dana masuk</dt><dd>{formatRupiah(BigInt(row.incoming))}</dd>
                  <dt>Terpakai</dt><dd>{formatRupiah(BigInt(row.spent))}</dd>
                </dl>
              </div>
            </details>;
          })}
        </section>
      </div>
    )}
  </div>;
}
