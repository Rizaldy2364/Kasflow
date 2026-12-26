import { useEffect, useId, useRef, useState } from "react";
import { formatRupiah, formatShortRupiah } from "@/lib/format";
import { afterSplash } from "@/components/use-reveals";
import type { Money } from "@/components/transaction-row";

export function nearestDay(x: number, width: number, count: number) {
  if (count <= 1 || width <= 0) return 0;
  return Math.round(Math.min(1, Math.max(0, x / width)) * (count - 1));
}

export function dailyPath(values: number[], annual = false) {
  const max = Math.max(1, ...values);
  const last = values.length - 1;
  // Daily points stay exactly on the recorded amounts. Round only the joins.
  const points = values.map((value, i) => {
    const before = values[i - 1], after = values[i + 1];
    const smooth = annual && value !== max && i && i < last && (value - before) * (after - value) >= 0
      ? value + (before + after - 2 * value) * .1 : value;
    return {
      x: last ? i * 350 / last : 175, y: 142 - 98 * smooth / max,
    };
  });
  if (!points.length) return { points, line: "" };
  let line = "M0 " + points[0].y;
  if (!last) line += " H350";
  // Harmonic slopes keep each segment inside the range of its endpoints.
  const deltas = points.slice(1).map((p, i) => p.y - points[i].y);
  const slopes = points.map((_, i) => {
    const a = deltas[i - 1], b = deltas[i];
    if (i === 0) return b;
    if (i === last) return a;
    if (a * b <= 0) return 0;
    return 2 * a * b / (a + b);
  });
  for (let i = 1; i <= last; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x;
    const shoulder = annual ? .42 : .48;
    const left = slopes[i - 1] ? 1 / 3 : shoulder;
    const right = slopes[i] ? 1 / 3 : shoulder;
    line += ` C${a.x + dx * left} ${a.y + slopes[i - 1] * left} ${b.x - dx * right} ${b.y - slopes[i] * right} ${b.x} ${b.y}`;
  }
  return { points, line };
}

type BarSummary = { period: string; total: string };
type Sample = { amount: Money; label: string; tick: string };

export function SpendingCurve({ samples, annualDescription, low, empty, bars }: {
  samples: Sample[]; annualDescription?: string; low?: number; empty: string; bars?: BarSummary;
}) {
  const peak = samples.reduce((best, point, i) =>
    BigInt(point.amount) > BigInt(samples[best].amount) ? i : best, 0);
  if (!samples.length || !BigInt(samples[peak].amount)) {
    return <div className="grid h-[174px] content-center gap-4 text-center text-sm text-text-secondary lg:h-[clamp(174px,calc(22vh+24px),294px)]">
      <svg aria-hidden="true" className="h-16 w-full text-control" viewBox="0 0 350 64" preserveAspectRatio="none">
        <path d="M1 32H349" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
      </svg>
      <p>{empty}</p>
    </div>;
  }
  const highest = samples[peak];
  return <Plot key={samples[0].label + samples.length} samples={samples} peak={peak} low={low} bars={bars}
    annual={!!annualDescription} description={annualDescription ?? `Pengeluaran harian tertinggi ${formatRupiah(BigInt(highest.amount))} pada ${highest.label}.`} />;
}

function Plot({ samples, peak, description, low, annual, bars }: {
  samples: Sample[]; peak: number; description: string; low?: number; annual: boolean; bars?: BarSummary;
}) {
  const annualLine = annual && !bars;
  const gradient = useId();
  const plot = useRef<HTMLDivElement>(null);
  const help = useId();
  const hitArea = useRef<SVGPathElement>(null);
  const [selected, select] = useState<number | null>(null);
  const values = samples.map(day => Number(day.amount));
  const { points, line } = bars ? {
    points: values.map((value, i) => ({
      x: (i + .5) * 350 / values.length, y: 150 - 108 * value / values[peak],
    })),
    line: "",
  } : dailyPath(values, annual);
  const label = (i: number) => samples[i].label + " · " + formatRupiah(BigInt(samples[i].amount));

  useEffect(() => {
    const node = plot.current!;
    const outside = (event: PointerEvent) => {
      if (!node.contains(event.target as Node)) select(null);
    };
    document.addEventListener("pointerdown", outside);
    if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.dataset.static = "";
      return () => document.removeEventListener("pointerdown", outside);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < .2) return;
      if (!node.hasAttribute("data-static")) node.dataset.draw = "";
      observer.disconnect();
    }, { threshold: .2, rootMargin: matchMedia("(width < 64rem)").matches ? "0px 0px -92px" : "0px" });
    const cancel = afterSplash(() => observer.observe(node));
    return () => {
      cancel();
      observer.disconnect();
      delete node.dataset.draw;
      delete node.dataset.static;
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  function pointAt(clientX: number) {
    const node = plot.current!;
    if (!node.hasAttribute("data-draw") && !node.hasAttribute("data-static")) node.dataset.static = "";
    const { left, width } = node.getBoundingClientRect();
    const x = clientX - left;
    select(bars && width ? Math.max(0, Math.min(samples.length - 1, Math.floor(x * samples.length / width)))
      : nearestDay(x, width, samples.length));
  }
  const last = samples.length - 1;
  const tickCount = Math.min(samples.length, bars ? (annual ? 6 : 8) : 3);
  const ticks = Array.from({ length: tickCount }, (_, i) => Math.floor(last * i / Math.max(1, tickCount - 1)));
  const position = (i: number) => ({ left: points[i].x / 3.5 + "%", top: points[i].y / 1.5 + "%" });
  const inset = annualLine && last && Math.min(peak, last - peak) / last < .12;
  return <div className={inset ? "px-6" : undefined}>
    <p className="sr-only" id={help}>{description} Gunakan panah kiri atau kanan untuk memilih titik. Esc untuk menutup.</p>
    <div ref={plot} data-daily={annual || bars ? undefined : ""} data-bars={bars ? "" : undefined} className="daily-curve relative h-[150px] lg:h-[clamp(150px,22vh,270px)]"
      role="slider" aria-label={annual ? "Pengeluaran bulanan" : "Pengeluaran harian"} aria-describedby={help} tabIndex={0}
      aria-valuemin={1} aria-valuemax={samples.length} aria-valuenow={(selected ?? peak) + 1}
      aria-valuetext={label(selected ?? peak)}
      onFocus={e => { if (!e.currentTarget.hasAttribute("data-draw")) e.currentTarget.dataset.static = ""; }}
      onPointerDown={e => {
        if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
        pointAt(e.clientX);
      }}
      onPointerMove={e => {
        if (e.pointerType === "mouse") {
          if (annualLine || (bars && e.target === e.currentTarget) || e.target === hitArea.current) pointAt(e.clientX);
          else select(null);
        } else if (e.currentTarget.hasPointerCapture(e.pointerId)) pointAt(e.clientX);
      }}
      onPointerCancel={annualLine ? undefined : () => select(null)}
      onPointerLeave={e => { if (e.pointerType === "mouse") select(null); }}
      onBlur={() => select(null)}
      onKeyDown={e => {
        const current = selected ?? peak;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") select(Math.max(0, current - 1));
        else if (e.key === "ArrowRight" || e.key === "ArrowUp") select(Math.min(samples.length - 1, current + 1));
        else if (e.key === "Home") select(0);
        else if (e.key === "End") select(samples.length - 1);
        else if (e.key === "Escape") select(null);
        else return;
        e.preventDefault();
      }}>
      {bars ? (
        <div role="img" aria-label={description} className="pointer-events-none absolute inset-0">
          <div className="pointer-events-auto flex cursor-default items-baseline justify-between gap-2">
            <strong className="large-number leading-tight tracking-tight whitespace-nowrap" title="Total pengeluaran"
              style={{ fontSize: "min(24px, " + 136 / bars.total.length + "cqw)" }}>
              {bars.total}
            </strong>
            <span className="shrink-0 text-xs text-text-secondary">{bars.period}</span>
          </div>
          <div className="absolute inset-0 flex items-end">
            {points.map(({ y }, i) => (
              <div key={i} className="flex h-full min-w-0 flex-1 items-end justify-center">
                <span className="day-bar" data-selected={selected === i || undefined}
                  style={{ height: y === 150 ? 0 : "max(2px, " + (150 - y) / 1.5 + "%)", animationDelay: i * 35 + "ms" }} />
              </div>
            ))}
          </div>
        </div>
      ) : <div role="img" aria-label={description} className="absolute inset-0 pointer-events-none">
        <svg className="absolute inset-0 size-full" viewBox="0 0 350 150" preserveAspectRatio="none" aria-hidden="true">
          {!annual && [8, 41, 74, 107, 140].map(y => (
            <path key={y} d={"M0 " + y + "H350"} stroke="var(--border)" strokeDasharray="4 6"
              vectorEffect="non-scaling-stroke" />
          ))}
          <defs>
            <linearGradient id={gradient} x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity={annual ? ".12" : ".06"} />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="plot-area" d={line + " V150 H0 Z"} fill={`url(#${gradient})`} />
        </svg>
        <div className="absolute inset-y-0 -inset-x-0.5 overflow-hidden">
          <div className="plot-window size-full overflow-hidden">
            <div className="size-full px-0.5">
              <svg className="size-full overflow-visible" viewBox="0 0 350 150" preserveAspectRatio="none" aria-hidden="true">
                <path d={line} stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        </div>
        <div className="plot-marks absolute inset-0">
          {!annual && peak !== 0 && <span className="plot-dot" style={position(0)} />}
          {low !== undefined && low !== peak && points[low] && <span className="plot-dot" style={position(low)} />}
          <span className="plot-dot" data-peak style={position(peak)} />
          <span className="plot-peak absolute -translate-x-1/2 -translate-y-full rounded-full bg-accent px-3 py-1 text-xs font-bold whitespace-nowrap text-black"
            style={{ left: annual ? position(peak).left : "clamp(42px, " + position(peak).left + ", 100% - 42px)", top: `calc(${position(peak).top} - 16px)` }}>
            {formatShortRupiah(Number(samples[peak].amount))}
          </span>
        </div>
        {annual && selected !== null && <>
          <span className="absolute inset-y-0 border-l border-control" style={{ left: position(selected).left }} />
          <span className="plot-dot" data-peak={selected === peak || undefined} data-selected style={position(selected)} />
        </>}
      </div>}
      {annualLine ? <span role="status" aria-live="polite" className="plot-tip">
        {selected !== null && label(selected)}
      </span> : <>
        {!bars && <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox="0 0 350 150"
          preserveAspectRatio="none" aria-hidden="true">
          <path ref={hitArea} d={line} fill="none" stroke="transparent" strokeWidth="44" strokeLinecap="round"
            vectorEffect="non-scaling-stroke" pointerEvents="stroke" />
        </svg>}
        {selected !== null && <DailyDetail horizontal={!!bars} sample={samples[selected]} {...position(selected)} />}
      </>}
    </div>
    <div aria-hidden="true" className="relative mt-2 h-4 text-[11px] text-text-secondary" style={{ visibility: !annualLine || selected === null ? "visible" : "hidden" }}>
      {ticks.map(i => <span key={i} className="absolute w-max -translate-x-1/2 whitespace-nowrap" style={{ left: position(i).left }}>{samples[i].tick}</span>)}
    </div>
  </div>;
}

function DailyDetail({ sample, left, top, horizontal }: { sample: Sample; horizontal: boolean; left: string; top: string }) {
  const below = parseFloat(top) < 50;
  return <div className="daily-detail pointer-events-none absolute inset-0 z-10" aria-hidden="true">
    {horizontal ? (
      <div className="bar-level absolute inset-0" style={{ transform: "translateY(" + top + ")" }}>
        <div className="bar-rule" />
      </div>
    ) : <>
      <div className="daily-guide absolute inset-0" style={{ transform: "translateX(" + left + ")" }} />
      <div className="daily-marker absolute inset-0" style={{ transform: "translate(" + left + ", " + top + ")" }}>
        <span className="plot-dot" data-selected />
      </div>
    </>}
    <div className="daily-anchor absolute inset-0" style={{
      transform: "translate(clamp(min(50%, 84px), " + left + ", max(50%, 100% - 84px)), " + top + ")",
    }}>
      <div className="daily-tooltip" data-below={below || undefined}>
        <span>{sample.label}</span>
        <strong>{formatRupiah(BigInt(sample.amount))}</strong>
      </div>
    </div>
  </div>;
}
