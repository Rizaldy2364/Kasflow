"use client";

import { Pending } from "@/components/motion";
import { reveal } from "./use-reveals";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function GoogleAuthButton({ label = "Masuk dengan Google" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/beranda",
      });
      if (result.error) {
        setError("Tidak dapat menghubungkan akun Google. Coba lagi.");
        setLoading(false);
      }
    } catch {
      setError("Tidak dapat menghubungkan akun Google. Coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div ref={reveal} data-reveal="row">
      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="w-full min-h-[44px] rounded-full border border-control bg-surface text-text-primary text-[14px] font-medium px-4 disabled:opacity-60"
      >
        {loading ? <Pending>Menghubungkan</Pending> : label}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-center text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
