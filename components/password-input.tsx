"use client";

import { useRef, useState, type ComponentProps } from "react";
import { AccountInput } from "./account-input";

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function togglePassword() {
    setVisible(current => !current);
    const field = input.current;
    if (!field?.value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    field.animate([
      { opacity: 0.1, transform: "translateY(3px)" },
      { opacity: 1, transform: "translateY(0)" },
    ], { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)" });
  }

  return (
    <div className="relative">
      <AccountInput
        {...props}
        ref={input}
        type={visible ? "text" : "password"}
        className="pr-12"
      />
      <button
        type="button"
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-controls={props.id}
        onClick={togglePassword}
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
