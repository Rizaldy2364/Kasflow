"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { ConfirmDialog } from "./confirm-dialog";

export function SignOutButton({ dirty, onExit }: { dirty: boolean; onExit: () => void }) {
  const [status, setStatus] = useState<"idle" | "confirm" | "pending" | "error">("idle");

  async function signOut() {
    if (status === "pending") return;
    setStatus("pending");
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
      onExit();
      window.location.replace("/login");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button type="button" onClick={() => setStatus("confirm")}
        className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-warm text-text-primary px-5 text-sm font-semibold hover:underline">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 3H4v18h6M9 12h12m-5-5 5 5-5 5" />
        </svg>
        Keluar
      </button>
      {status !== "idle" && (
        <ConfirmDialog title="Keluar dari Kashflow?" action="Keluar" confirm={signOut}
          pending={status === "pending" ? "Keluar" : undefined} cancel={() => setStatus("idle")}>
          <p>{dirty ? "Perubahan yang belum disimpan akan hilang." : "Anda perlu masuk lagi untuk melihat catatan keuangan."}</p>
          {status === "error" && <p role="alert" className="mt-3">Gagal keluar. Coba lagi.</p>}
        </ConfirmDialog>
      )}
    </>
  );
}
