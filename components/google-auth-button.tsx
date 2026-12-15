"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function GoogleAuthButton({ label = "Masuk dengan Google" }: { label?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleGoogle() {
    setLoading(true);
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/beranda",
    });
  }

  return (
    <button
      type="button"
      onClick={handleGoogle}
      disabled={loading}
      className="w-full min-h-[44px] rounded-full border border-border bg-surface text-text-primary text-[14px] font-medium px-4 transition-opacity disabled:opacity-60"
    >
      {loading ? "Menghubungkan..." : label}
    </button>
  );
}
