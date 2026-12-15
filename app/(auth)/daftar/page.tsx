"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { authClient } from "@/lib/auth-client";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";

    try {
      const res = await authClient.signUp.email(
        {
          name: name.trim(),
          email: email.trim(),
          password,
        },
        {
          headers: {
            "x-timezone": timezone,
          },
        },
      );

      if (res.error) {
        setError("Pendaftaran gagal. Periksa koneksi atau pengiriman email.");
        return;
      }

      router.push(`/verifikasi-otp?email=${encodeURIComponent(email.trim())}`);
    } catch {
      setError("Pendaftaran gagal. Periksa koneksi atau pengiriman email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Buat akun"
      subtitle="Mulai catat pengeluaran harian dalam hitungan detik."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="daftar-nama"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Nama
          </label>
          <input
            id="daftar-nama"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama panggilan"
            className="w-full min-h-[44px] rounded-xl border border-border bg-surface px-3.5 text-[14px] text-text-primary outline-none focus:border-text-primary"
          />
        </div>

        <div>
          <label
            htmlFor="daftar-email"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Email
          </label>
          <input
            id="daftar-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full min-h-[44px] rounded-xl border border-border bg-surface px-3.5 text-[14px] text-text-primary outline-none focus:border-text-primary"
          />
        </div>

        <div>
          <label
            htmlFor="daftar-password"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Kata sandi
          </label>
          <input
            id="daftar-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            className="w-full min-h-[44px] rounded-xl border border-border bg-surface px-3.5 text-[14px] text-text-primary outline-none focus:border-text-primary"
          />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] rounded-full bg-accent text-[#111111] text-[14px] font-semibold px-4 transition-opacity disabled:opacity-60"
        >
          {loading ? "Mendaftarkan..." : "Daftar"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[12px] text-text-secondary">atau</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton label="Daftar dengan Google" />

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-text-primary underline underline-offset-4"
        >
          Masuk
        </Link>
      </p>
    </AuthShell>
  );
}
