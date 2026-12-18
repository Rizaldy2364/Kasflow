"use client";

import { useEffect, useRef } from "react";

export function ServiceWorker() {
  const offline = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const dialog = offline.current!;
    const showOffline = () => {
      if (!navigator.serviceWorker.controller || dialog.open) return;
      // Reuse the worker's public page even when a private screen was already open.
      const frame = document.createElement("iframe");
      frame.title = "Kashflow offline";
      frame.className = "size-full border-0";
      frame.src = "/offline.html";
      dialog.replaceChildren(frame);
      dialog.showModal();
    };
    window.addEventListener("offline", showOffline);
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    if (!navigator.onLine) showOffline();
    return () => window.removeEventListener("offline", showOffline);
  }, []);

  return <dialog data-offline ref={offline} aria-label="Kashflow offline" onCancel={event => event.preventDefault()}
    className="fixed inset-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-bg p-0 backdrop:bg-bg" />;
}
