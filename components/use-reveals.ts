export function afterSplash(start: () => void) {
  const splash = document.querySelector(".splash")?.getAnimations?.()[0];
  if (!splash || splash.playState === "finished") {
    start();
    return () => {};
  }
  let cancelled = false;
  const ready = () => { if (!cancelled) start(); };
  void splash.finished.then(ready, ready);
  return () => { cancelled = true; };
}

// Only React refs can enroll elements. A streamed subtree may still be waiting
// for hydration even when the surrounding app shell has mounted.
const waiting = new Set<HTMLElement>();
let observer: IntersectionObserver | undefined;
let resize: ResizeObserver | undefined;
let cancelSplash: (() => void) | undefined;

function remove(item: HTMLElement) {
  if (!waiting.delete(item)) return;
  observer?.unobserve(item);
  if (waiting.size) return;
  cancelSplash?.();
  resize?.disconnect();
  observer?.disconnect();
  observer = undefined;
  resize = undefined;
  cancelSplash = undefined;
}

function start(nav: HTMLElement | null) {
  function observe() {
    if (!waiting.size) return;
    observer?.disconnect();
    const covered = nav?.clientHeight ? Math.max(0, innerHeight - nav.getBoundingClientRect().top) : 0;
    observer = new IntersectionObserver((entries, active) => {
      if (active !== observer) return;
      let row = 0, card = 0;
      for (const entry of entries) {
        const item = entry.target as HTMLElement;
        if (!entry.isIntersecting || !waiting.has(item)) continue;
        const index = item.dataset.reveal === "row" ? row++ : card++;
        item.style.setProperty("--index", String(index < 8 ? index : 0));
        item.dataset.enter = "";
        remove(item);
      }
    }, { rootMargin: `0px 0px -${covered}px` });
    waiting.forEach(item => observer?.observe(item));
  }
  observe();
  if (nav && window.ResizeObserver) {
    resize = new ResizeObserver(observe);
    resize.observe(nav);
  }
}

export function reveal(item: HTMLElement | null) {
  if (!item || !item.hasAttribute("data-reveal") || item.hasAttribute("data-enter")) return;
  if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    item.dataset.enter = "instant";
    return;
  }
  waiting.add(item);
  if (waiting.size === 1) {
    const nav = item.closest(".app-shell")?.querySelector<HTMLElement>(".mobile-nav") ?? null;
    cancelSplash = afterSplash(() => start(nav));
  } else {
    observer?.observe(item);
  }
  return () => remove(item);
}

export const revealCard = { ref: reveal, "data-reveal": "" };
