"use client";

import { useState, type ComponentProps, type InputEvent } from "react";

type Run = { start: number; end: number };

export function AccountInput(props: ComponentProps<"input">) {
  const [run, setRun] = useState<Run | null>(null);
  const value = String(props.value ?? "");

  function revealCharacter(event: InputEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const { inputType, isComposing, data } = event.nativeEvent;
    if (inputType !== "insertText" || isComposing || input.scrollLeft ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRun(null);
      return;
    }

    const next = input.value;
    const count = data?.length || next.length - value.length;
    if (count < 1 || count > 2) {
      setRun(null);
      return;
    }

    // Email inputs have no selectionStart. Find the unchanged prefix instead.
    let start = 0;
    if (input.selectionStart !== null) {
      start = input.selectionStart - count;
    } else {
      while (start < next.length - count && value[start] === next[start]) start++;
    }
    if (start < 0) return;
    setRun({ start: run?.end === start ? run.start : start, end: start + count });
  }

  // Keep the native field for editing, selection and autofill. Never copy hidden
  // password characters into the temporary animation layer.
  const text = props.type === "password" ? "•".repeat(value.length) : value;
  return (
    <div className="account-input relative">
      <input {...props} onInput={revealCharacter}
        onBlur={() => setRun(null)} onScroll={() => setRun(null)}
        onCompositionStart={() => setRun(null)} />
      {run && value && (
        <span className="typing-line" aria-hidden="true">
          {text.slice(0, run.start)}
          {Array.from(text.slice(run.start, run.end)).map((character, index, letters) => (
            <span key={run.start + index}
              onAnimationEnd={index === letters.length - 1 ? () => setRun(null) : undefined}>
              {character}
            </span>
          ))}
          {text.slice(run.end)}
        </span>
      )}
    </div>
  );
}
