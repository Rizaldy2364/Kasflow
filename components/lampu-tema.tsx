"use client";

import { useRef, useSyncExternalStore } from "react";
import { Segments } from "./motion";

const modes = { sistem: "Ikuti sistem", terang: "Terang", gelap: "Gelap" };
type Mode = keyof typeof modes;
const dark = "(prefers-color-scheme: dark)";

function subscribe(update: () => void) {
  const system = matchMedia(dark);
  system.addEventListener("change", update);
  window.addEventListener("tema", update);
  return () => {
    system.removeEventListener("change", update);
    window.removeEventListener("tema", update);
  };
}

function current() {
  const mode = document.documentElement.dataset.tema;
  return mode === "gelap" || mode === "terang" ? mode : "sistem";
}

function isLight(mode: Mode) {
  return mode === "terang" || (mode === "sistem" && !matchMedia(dark).matches);
}

function change(mode: Mode) {
  const root = document.documentElement;
  const apply = () => {
    root.dataset.tema = mode;
    document.cookie = "tema=" + mode + "; Path=/; Max-Age=31536000; SameSite=Lax";
    window.dispatchEvent(new Event("tema"));
  };
  const lamp = document.querySelector(".lampu")?.getBoundingClientRect();
  if (!lamp || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches ||
      isLight(mode) === isLight(current())) return apply();

  const x = lamp.left + 13, y = lamp.top + 16;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(apply);
  void transition.ready.then(() => {
    root.animate({ clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`) }, {
      duration: 850, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)",
    });
  }, () => { /* A newer transition can skip this animation. */ });
}

export function ThemeColors() {
  const mode = useSyncExternalStore(subscribe, current, () => "sistem");
  return <>
    <meta name="theme-color" media="(prefers-color-scheme: light)" content={mode === "gelap" ? "#0f0e0c" : "#f3efe8"} />
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content={mode === "terang" ? "#f3efe8" : "#0f0e0c"} />
  </>;
}

export function ThemeChoices() {
  const selected = useSyncExternalStore(subscribe, current, () => "sistem");
  return <Segments label="Tema warna" value={selected} className="mt-3 grid grid-cols-3 rounded-full bg-warm">
    {Object.entries(modes).map(([mode, label]) =>
      <button type="button" key={mode} aria-pressed={selected === mode} onClick={() => change(mode as Mode)}
        className="min-h-12 rounded-full px-1 text-sm font-semibold aria-pressed:text-bg">{label}</button>)}
  </Segments>;
}

export function LampuTema() {
  const light = useSyncExternalStore(subscribe, () => isLight(current()), () => true);
  const drag = useRef<{ id: number; start: number; distance: number } | null>(null);
  const cord = useRef<HTMLSpanElement>(null);
  function reset() {
    drag.current = null;
    cord.current!.style.removeProperty("--pull");
  }
  function flip(tap: boolean) {
    const node = cord.current!;
    if (tap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.animate([{ transform: "translateY(0)" }, { transform: "translateY(20px)", offset: .2,
        easing: "cubic-bezier(.3,1.8,.5,1)" }, { transform: "translateY(0)" }], 690);
    }
    change(light ? "gelap" : "terang");
  }
  return <button type="button" role="switch" aria-checked={light} aria-label="Ganti tema warna, tarik tali ke bawah"
    className="lampu relative ml-auto h-[46px] w-12 shrink-0 touch-none select-none rounded-xl"
    onClick={e => { if (e.detail === 0) flip(true); }}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, start: e.clientY, distance: 0 };
    }}
    onPointerMove={e => {
      const pull = drag.current;
      if (pull?.id !== e.pointerId) return;
      pull.distance = Math.min(26, e.clientY - pull.start);
      cord.current!.style.setProperty("--pull", Math.max(0, pull.distance) + "px");
    }}
    onLostPointerCapture={reset} onPointerCancel={reset}
    onPointerUp={e => {
      const pull = drag.current;
      if (pull?.id !== e.pointerId) return;
      reset();
      const tap = Math.abs(pull.distance) < 3;
      if (tap || pull.distance > 12) flip(tap);
    }}>
    <span aria-hidden="true" className="absolute top-[16px] left-0 h-12 w-7 overflow-hidden">
      <span ref={cord} className="cord" />
    </span>
    <svg viewBox="0 0 48 46" aria-hidden="true" className="relative" fill="currentColor">
      <path d="M24 8L35 22L31 40M24 41h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 17Q4 4 18 4L26 14Z" />
      <circle cx="12" cy="16" r="3.6" fill="var(--bulb)" />
    </svg>
  </button>;
}
