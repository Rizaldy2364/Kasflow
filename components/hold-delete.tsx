"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { duration } from "./motion";

export const HOLD_MS = 1000;
const LONG_HOLD_MS = 3000;

export type Deletion = {
  request: () => Promise<Response>;
  done: () => void;
  message?: string;
  account?: boolean;
  restore?: boolean;
};

type Source = number | " " | "Enter";
type Phase = "idle" | "holding" | "shrink" | "collect" | "fill" | "waiting" | "success" | "failure";

// Adapted from Gulp by Code and Chill. The letters and bin share one coordinate system.
function Gulp() {
  const clip = useId();
  const bin = "M14.5 17H33.5L31.6 38.2A3 3 0 0 1 28.6 41H19.4A3 3 0 0 1 16.4 38.2Z";
  return <svg className="gulp absolute h-10 w-full overflow-visible" viewBox="0 0 120 48" fill="currentColor">
    <defs><clipPath id={clip}><path d={bin} /></clipPath></defs>
    <g className="gulp-seat">
      <g className="gulp-can" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <g clipPath={`url(#${clip})`}>
          <path className="gulp-level" stroke="none" fill="currentColor" d="M-14 0Q-2 -4 10 0T34 0T58 0V64H-14Z" />
        </g>
        <path d={bin} />
        <path className="gulp-lid" d="M11.5 13H36.5M19.5 13a4.5 4.5 0 0 1 9 0" />
      </g>
    </g>
    {"Hapus".split("").map((letter, i) => (
      <g key={letter} transform={`translate(${50 + i * 13} 30)`}>
        <text textAnchor="middle" fontSize="19" style={{ "--flight": -(20 + i * 13) + "px", animationDelay: 380 + i * 100 + "ms" } as React.CSSProperties}>
          {letter}
        </text>
      </g>
    ))}
  </svg>;
}

export function HoldDelete({ request, done, restore, account, disabled, message = "Berhasil dihapus", lock }: Deletion & {
  disabled?: boolean;
  lock: (busy: boolean) => void;
}) {
  const holdMs = restore || account ? LONG_HOLD_MS : HOLD_MS;
  const secondsRequired = holdMs / 1000;
  const instruction = "Tahan " + secondsRequired + " detik untuk " + (restore ? "memulihkan" : account ? "menghapus akun" : "menghapus");
  const description = useId();
  const button = useRef<HTMLButtonElement>(null);
  const active = useRef<Source | null>(null);
  const interval = useRef<ReturnType<typeof setInterval>>(undefined);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const holding = phase === "holding";
  const failed = phase === "failure";
  const busy = !holding && !failed && phase !== "idle";
  const success = phase === "success";

  const cancel = useCallback((source?: Source) => {
    if (active.current === null || (source !== undefined && source !== active.current)) return;
    active.current = null;
    clearInterval(interval.current);
    clearTimeout(timeout.current);
    setPhase("idle");
    setSeconds(0);
  }, []);

  useEffect(() => {
    const dialog = button.current?.closest("dialog");
    const stop = () => cancel();
    dialog?.addEventListener("cancel", stop);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      dialog?.removeEventListener("cancel", stop);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
      clearInterval(interval.current);
      clearTimeout(timeout.current);
      active.current = null;
    };
  }, [cancel]);

  async function submit() {
    clearInterval(interval.current);
    const node = button.current;
    if (!node || node.disabled || node.closest("dialog")?.open === false) return cancel();
    active.current = null;
    lock(true);
    const result = request().then(response => response.ok ? "" :
      response.status === 429 ? "Tunggu satu menit." : restore ? "Pemulihan gagal." : "Gagal menghapus.",
      () => "Koneksi gagal.");
    navigator.vibrate?.(20);

    function show(next: Phase, token: string) {
      setPhase(next);
      return new Promise<void>(resolve => {
        timeout.current = setTimeout(resolve, duration(node!, token));
      });
    }

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await show("waiting", "--press");
    } else {
      await show("shrink", "--delete-shrink");
      if (!restore) await show("collect", "--delete-collect");
      await show("fill", "--delete-fill");
      setPhase("waiting");
    }
    const failure = await result;
    if (!node.isConnected) return;
    if (failure) {
      setError(failure);
      setPhase("failure");
      lock(false);
      return;
    }
    await show("success", "--delete-result");
    if (!node.isConnected) return;
    const status = document.getElementById("deletion-status");
    if (status) status.textContent = message;
    done();
  }

  function start(source: Source) {
    if (disabled || active.current !== null || busy) return;
    active.current = source;
    setPhase("holding");
    setSeconds(0);
    if (secondsRequired > 1) interval.current = setInterval(() => setSeconds(n => n + 1), 1000);
    timeout.current = setTimeout(submit, holdMs);
  }

  const status = success ? message : failed ? error + " Coba lagi." : busy ? (restore ? "Sedang memulihkan" : "Sedang menghapus") :
    holding ? (secondsRequired - seconds) + " detik lagi" : "";

  return (
    <div className="min-w-0" data-delete-phase={phase} data-restore={restore}>
      <button ref={button} type="button" aria-describedby={description} disabled={disabled} aria-disabled={busy || !!disabled}
        aria-label={failed ? "Coba lagi" : instruction}
        className="hold-delete relative grid h-full w-full touch-none place-items-center rounded-full px-2 text-sm font-bold select-none hover:brightness-95 disabled:opacity-50"
        onContextMenu={e => e.preventDefault()}
        onPointerDown={e => {
          if (e.button !== 0 || e.isPrimary === false) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start(e.pointerId);
        }}
        onPointerMove={e => {
          const box = e.currentTarget.getBoundingClientRect();
          if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) cancel(e.pointerId);
        }}
        onPointerLeave={e => cancel(e.pointerId)} onPointerCancel={e => cancel(e.pointerId)}
        onPointerUp={e => cancel(e.pointerId)} onLostPointerCapture={e => cancel(e.pointerId)}
        onBlur={() => cancel()}
        onKeyDown={e => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            if (!e.repeat) start(e.key);
          }
        }}
        onKeyUp={e => {
          if (e.key === " " || e.key === "Enter") { e.preventDefault(); cancel(e.key); }
        }}>
        <span aria-hidden="true" className="hold-track absolute inset-0 overflow-hidden rounded-full border border-danger">
          <span className="block size-full origin-left bg-danger opacity-40" data-holding={holding}
            style={{ transform: holding || busy ? "scaleX(1)" : "scaleX(0)",
              transitionDuration: holding ? holdMs + "ms" : "var(--exit)",
              transitionTimingFunction: holding ? "linear" : "ease-out" }} />
        </span>
        {!busy && <span aria-hidden="true" className="relative flex items-center justify-center gap-2">
          {failed ? <>
            <svg className="shrink-0 text-danger" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M12 6v8m0 2v2" />
            </svg>
            <span>{error} Coba lagi</span>
          </> : holding ? status : <span>
            {restore ? "Pulihkan" : account ? "Hapus akun" : "Hapus"}
            <span className="block text-xs font-medium">Tahan {secondsRequired} detik</span>
          </span>}
        </span>}
        {busy && <span aria-hidden="true" className="invisible">Tahan {secondsRequired} detik</span>}
        {busy && <span aria-hidden="true" className={"delete-icon absolute grid size-10 place-items-center rounded-full " +
          (restore ? success ? "bg-income text-bg" : "bg-text-primary text-bg" : "gulp-motion")}>
          {!restore && <Gulp />}
          {(phase === "fill" || phase === "waiting") && <span className="delete-ring absolute -inset-1">
            <span /><span />
          </span>}
          {(restore || success) && <svg key={String(success)} width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={success ? "M5 12l5 5L20 7" : "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2"} />
          </svg>}
        </span>}
      </button>
      {busy && <span aria-hidden="true" className="absolute inset-y-0 left-0 grid w-[calc(50%-6px)] place-items-center text-center text-xs">{status}</span>}
      <span id={description} className="sr-only">{instruction}. Lepaskan untuk membatalkan.</span>
      <span role="status" aria-atomic="true" className="sr-only">{status}</span>
    </div>
  );
}
