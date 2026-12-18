"use client";

import { useState, type ComponentProps } from "react";

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className="min-h-11 w-full rounded-xl border border-border bg-surface pr-12 pl-3.5 text-sm text-text-primary outline-none focus:border-text-primary"
      />
      <button
        type="button"
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-controls={props.id}
        onClick={() => setVisible(!visible)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-4"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
          <g className={`origin-center motion-safe:transition-transform motion-safe:duration-(--page) ${visible ? "-translate-y-[3px]" : ""}`}>
            <path d="M2 12s4 7 10 7 10-7 10-7" />
            <path d="M2 12s4-7 10-7 10 7 10 7" vectorEffect="non-scaling-stroke"
              className={`origin-center motion-safe:transition-transform motion-safe:duration-(--page) ${visible ? "-scale-y-100" : ""}`} />
            <circle cx="12" cy="12" r="3"
              className={`origin-center motion-safe:transition-[scale,opacity] motion-safe:duration-(--press) ${visible ? "scale-y-0 opacity-0" : ""}`} />
            <path d="M6 16.5 4 19m8 0v3m6-5.5 2 2.5"
              className={`motion-safe:transition-opacity motion-safe:duration-(--page) ${visible ? "" : "opacity-0"}`} />
          </g>
        </svg>
      </button>
    </div>
  );
}
