"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={"skeleton block rounded-xl " + className} />;
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div role="status" aria-label="Memuat transaksi" className="divide-y divide-border">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex h-[52px] items-center gap-3.5 box-content py-1.5">
          <Skeleton className="size-[42px]" />
          <div className="flex-1">
            <Skeleton className="mb-2 h-3 w-1/2" />
            <Skeleton className="h-2 w-1/3" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function Pending({ children }: { children: ReactNode }) {
  return <span role="status" className="inline-flex items-center justify-center gap-2 align-middle">
    <span aria-hidden="true" className="spinner size-4 rounded-full border-2 border-current border-r-transparent" />
    {children}
  </span>;
}

export function Toast({ children, dismiss }: { children: ReactNode; dismiss: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    const timeout = setTimeout(dismiss, duration(node, "--notice") + duration(node, "--exit"));
    return () => clearTimeout(timeout);
  }, [dismiss]);
  return <p role="status" ref={ref} className="toast fixed inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] z-50 mx-auto w-fit max-w-sm rounded-2xl border border-border bg-surface px-5 py-3 text-sm shadow-sm">{children}</p>;
}

export function duration(node: Element, token: string) {
  // CSS minification can rewrite 3500ms as 3.5s. Timers and Web Animations need milliseconds.
  const value = getComputedStyle(node).getPropertyValue(token).trim();
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
}

export function stagger(index: number) {
  return index < 8 ? { className: "stagger", style: { "--index": index } as CSSProperties } : {};
}

export function Segments({ value, label, children, className }: {
  value: string; label: string; children: ReactNode; className: string;
}) {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = marker.current!;
    const group = bar.parentElement!;
    const selected = group.querySelector<HTMLElement>('[aria-pressed="true"],label:has(:checked)');
    bar.hidden = !selected;
    if (!selected) return;
    const place = () => {
      bar.style.width = selected.offsetWidth + "px";
      bar.style.transform = "translateX(" + selected.offsetLeft + "px)";
      if (group.classList.contains("history-filters") && group.clientWidth) {
        const start = selected.offsetLeft;
        const end = start + selected.offsetWidth;
        if (start < group.scrollLeft || end > group.scrollLeft + group.clientWidth) {
          group.scrollTo({ left: start - (group.clientWidth - selected.offsetWidth) / 2,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(group);
    observer.observe(selected);
    return () => observer.disconnect();
  }, [value]);
  return <div role="group" aria-label={label} className={"segments relative isolate " + className}>
    <span ref={marker} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-full bg-text-primary" />
    {children}
  </div>;
}

export async function leave(node: HTMLElement | null, shrink = false) {
  if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const transform = shrink || matchMedia("(min-width: 768px)").matches
    ? "scale(.965)" : "translateY(20px)";
  const animation = node.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform }], {
    duration: duration(node, "--exit"),
    easing: getComputedStyle(node).getPropertyValue("--ease-outgoing").trim(),
    fill: "forwards",
  });
  await animation.finished.catch(() => {});
  return animation;
}
