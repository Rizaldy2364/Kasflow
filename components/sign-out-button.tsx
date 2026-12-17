"use client";

import { Pending } from "@/components/motion";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");

  async function signOut() {
    setStatus("pending");
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
      window.location.replace("/login");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mt-7 border-t border-border pt-5">
      <button
        type="button"
        onClick={signOut}
        disabled={status === "pending"}
        className="flex min-h-12 items-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-semibold hover:border-text-primary disabled:opacity-60"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 4H4v16h6m0-8h11m-5-5 5 5-5 5" />
        </svg>
        {status === "pending" ? <Pending>Keluar</Pending> : "Keluar"}
      </button>
      {status === "error" && <p role="alert" className="mt-3 text-sm">Gagal keluar. Coba lagi.</p>}
    </div>
  );
}
