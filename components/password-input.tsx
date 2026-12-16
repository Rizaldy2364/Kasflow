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
          {visible ? (
            <path d="m3 3 18 18M9 5.4A10 10 0 0 1 12 5c6 0 10 7 10 7s-1 2-3 4M6 7C3.5 9 2 12 2 12s4 7 10 7c2 0 3.5-.5 5-1.5M10 10a3 3 0 0 0 4 4" />
          ) : (
            <>
              <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
