"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { expenseColors } from "@/components/spending";
import { expenseLabels } from "@/lib/expense-types";
import { FundMode, FundRows } from "@/components/fund-details";
import { Skeleton } from "@/components/motion";
import { TransferButton } from "@/components/transfer-button";
import type { Money } from "@/components/transaction-row";
import { afterSplash, revealCard } from "@/components/use-reveals";
import { fundChart, type Funds } from "@/lib/funds";
import { formatRupiah } from "@/lib/format";

const panel = "home-funds @container min-w-0 rounded-[28px] border border-border bg-surface px-5 pt-[22px] pb-3 lg:px-6";
const strokes = { needs: "stroke-text-primary", fun: "stroke-accent", savings: "stroke-(--saving)" };
type Frame = { sweep: number; shares: number[] };

function useRing(target: number[], started: boolean) {
  const [frame, setFrame] = useState<Frame>({ sweep: 0, shares: target });
  const current = useRef(frame);
  const [needs, fun, savings] = target;
  useLayoutEffect(() => {
    if (!started) return;
    const from = current.current;
    const first = from.sweep === 0;
    const duration = first ? 1400 : 700;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0;
    const start = performance.now();
    function tick(now: number) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      const progress = (1 - Math.cos(Math.PI * t)) / 2;
      const shares = [needs, fun, savings].map((end, i) =>
        first || t === 1 ? end : from.shares[i] + (end - from.shares[i]) * progress);
      current.current = { shares,
        sweep: from.sweep + (100 - from.sweep) * progress };
      setFrame(current.current);
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [needs, fun, savings, started]);
  return frame;
}

function arcPoint(percent: number) {
  const radians = percent * Math.PI / 50;
  return [70 + 58 * Math.cos(radians), 70 + 58 * Math.sin(radians)].join(" ");
}

function Donut({ funds, started }: { funds: Funds<Money>; started: boolean }) {
  const id = useId();
  const rows = useMemo(() => fundChart(funds), [funds]);
  const { shares, sweep } = useRing(rows.map(row => row.share), started);
  const [selected, select] = useState<number | null>(null);
  const active = selected !== null && rows[selected].share > 0 ? rows[selected] : null;
  const label = formatRupiah(active?.remaining ?? BigInt(funds.totalRemaining));
  useEffect(() => {
    if (selected === null) return;
    function outside(event: PointerEvent) {
      if (!(event.target instanceof Element && event.target.closest(".fund-hit"))) select(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") select(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [selected]);
  const angle = sweep * 3.6;
  const multiple = shares.filter(n => n > 0).length > 1;
  const ring = { cx: 70, cy: 70, r: 58, pathLength: 100, fill: "none" };
  return <div className="fund-donut relative mx-auto my-7 size-[176px]">
    <svg role="group" aria-label="Rincian dana per kategori" viewBox="0 0 140 140" className="size-full -rotate-90 overflow-visible" strokeWidth="15">
      <defs>
        <clipPath id={id + "-lower"}><rect y="70" width="140" height="70" /></clipPath>
        <clipPath id={id + "-upper"}><rect width="140" height="70" /></clipPath>
        <mask id={id} fill="white">
          <g clipPath={"url(#" + id + "-lower)"}>
            <rect x="-30" y="-30" width="200" height="100" transform={"rotate(" + Math.min(180, angle) + " 70 70)"} />
          </g>
          <g clipPath={"url(#" + id + "-upper)"}>
            <rect x="-30" y="70" width="200" height="100" transform={"rotate(" + Math.max(0, angle - 180) + " 70 70)"} />
          </g>
        </mask>
      </defs>
      <circle {...ring} className="stroke-warm" />
      <g mask={"url(#" + id + ")"} pointerEvents="none">
        {rows.map(({ key }, i) => {
          const share = shares[i];
          if (!share) return null;
          const offset = shares.slice(0, i).reduce((sum, n) => sum + n, 0);
          const segment = { ...ring, strokeDasharray: share === 100 ? undefined : share + " 101", strokeDashoffset: -offset };
          return <g key={key} className={strokes[key]} opacity={active && selected !== i ? .55 : 1}>
            <circle {...segment} />
            <circle {...segment} className="origin-center" style={{ transform: selected === i ? "scale(1.05)" : "scale(1)" }} />
          </g>;
        })}
        {multiple && shares.map((share, i) => share > 0 && <path key={i} d="M120.5 70H135.5" strokeWidth=".85"
          className="stroke-surface" transform={"rotate(" + shares.slice(0, i).reduce((v, n) => v + n * 3.6, 0) + " 70 70)"} />)}
      </g>
      {sweep === 100 && rows.map(({ key, share }, i) => {
        if (!share || !shares[i]) return null;
        const start = shares.slice(0, i).reduce((sum, n) => sum + n, 0);
        const end = start + Math.min(shares[i], 99.9999);
        return <path key={key} className="fund-hit cursor-pointer outline-none" role="button" tabIndex={0}
          aria-label={expenseLabels[key]} aria-pressed={selected === i} aria-describedby={id + key}
          d={`M${arcPoint(start)} A58 58 0 ${shares[i] > 50 ? 1 : 0} 1 ${arcPoint(end)}`}
          fill="none" stroke="transparent" strokeWidth="36" pointerEvents="stroke"
          onPointerEnter={e => { if (e.pointerType === "mouse") select(i); }}
          onPointerLeave={e => { if (e.pointerType === "mouse") select(null); }}
          onClick={() => select(i)} onBlur={() => select(null)}
          onFocus={e => { if (e.currentTarget.matches(":focus-visible")) select(i); }}
          onKeyDown={e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); }
          }} />;
      })}
    </svg>
    <div key={active?.key ?? funds.mode} className="fund-value pointer-events-none absolute inset-0 grid place-content-center text-center">
      <span className="text-[10px] leading-[normal] font-semibold tracking-[.12em] text-text-secondary uppercase">{active ? expenseLabels[active.key] : "Sisa dana"}</span>
      <strong className="large-number mt-1 max-w-[120px] leading-none tracking-tight wrap-anywhere"
        style={{ fontSize: Math.min(28, 245 / label.length) }}>{label}</strong>
    </div>
    {rows.map(({ key, incoming, used, remaining, offset, share }, i) => {
      if (!share) return null;
      const mid = (offset + share / 2) * Math.PI / 50;
      const above = Math.cos(mid) > 0;
      return <div key={key} id={id + key} role="tooltip" aria-hidden={selected !== i}
        className={"fund-tip pointer-events-none absolute z-10 w-[min(216px,100cqw)] rounded-2xl border border-border bg-surface px-4 py-3 text-xs shadow-lg " +
          (above ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top")}
        style={{ left: 88 + Math.sin(mid) * 20, transform: selected === i ? "translateX(-50%)" : "translateX(-50%) scale(.94)", opacity: selected === i ? 1 : 0 }}>
        <div className="mb-2 flex items-center gap-2 font-semibold">
          <span className={"size-2 rounded-full " + expenseColors[key]} />{expenseLabels[key]}
          <span className="ml-auto">{used === null ? "—" : String(used) + "%"} terpakai</span>
        </div>
        <div className="flex flex-wrap justify-between gap-x-2"><span className="text-text-secondary">Dana awal</span>{formatRupiah(incoming)}</div>
        <div className="mt-1 flex flex-wrap justify-between gap-x-2"><span className="text-text-secondary">Terpakai</span>{formatRupiah(BigInt(funds.categories[key].spent))}</div>
        <span className="sr-only">Sisa {formatRupiah(remaining)}</span>
      </div>;
    })}
  </div>;
}

export function FundsCard({ funds, retry, onMode }: {
  funds?: Funds<Money>; retry?: () => void; onMode?: (mode: Funds["mode"]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const loaded = !!funds;
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || started) return;
    if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setStarted(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setStarted(true);
        observer.disconnect();
      }
    });
    const cancel = afterSplash(() => observer.observe(node));
    return () => {
      cancel();
      observer.disconnect();
    };
  }, [loaded, started]);

  if (!funds) return <div className={panel} aria-hidden="true">
    <div className="flex items-center justify-between gap-2"><Skeleton className="h-5 w-2/5" /><Skeleton className="h-10 w-1/2 rounded-full" /></div>
    <svg viewBox="0 0 140 140" className="mx-auto my-7 size-[176px] fill-none stroke-warm">
      <circle cx="70" cy="70" r="58" strokeWidth="15" />
    </svg>
    <FundRows /><Skeleton className="h-11 w-full" />
  </div>;
  const empty = fundChart(funds).every(row => !row.incoming && !row.remaining);
  return <section {...revealCard} className={panel}>
    <header className="flex items-center justify-between gap-2">
      <h2 className="large-number shrink-0 text-[clamp(18px,6.6cqw,24px)] leading-tight tracking-tight whitespace-nowrap">Dana per kategori</h2>
      <FundMode mode={funds.mode} refresh={retry} onMode={onMode} />
    </header>
    <div ref={ref}><Donut funds={funds} started={started} /></div>
    {empty ? <p className="pb-4 text-center text-sm text-text-secondary">Catat pemasukan untuk mengisi kategori</p>
      : <FundRows funds={funds} started={started} />}
    <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-border pt-2">
      <TransferButton small refresh={retry} />
      <Link href="/tabungan" className="inline-flex min-h-11 items-center gap-1 px-1 text-[13px] font-semibold">
        Tabungan
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </Link>
    </div>
  </section>;
}
