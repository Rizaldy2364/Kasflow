import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

// Close before React removes the node so Chrome restores the opener's focus.
export function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return ref;
}

export function keepDialogFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
    "button, input, select, textarea, a[href], [tabindex]",
  )).filter(el => el.tabIndex >= 0 && el.getClientRects().length &&
    !el.matches(":disabled, input[type=radio]:not(:checked)") && getComputedStyle(el).visibility !== "hidden");
  const first = items[0];
  const last = items.at(-1);
  if (!first || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
