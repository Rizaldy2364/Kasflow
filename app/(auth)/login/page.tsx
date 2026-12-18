"use client";

import { Pending } from "@/components/motion";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PasswordInput } from "@/components/password-input";
import { AuthShell } from "@/components/auth-shell";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { authClient } from "@/lib/auth-client";

function DeletionNotice() {
  const params = useSearchParams();
  return params.get("akun") === "dihapus" ? (
    <p role="status" className="mb-4 text-sm">Akun dan semua datanya sudah dihapus.</p>
  ) : null;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await authClient.signIn.email({
      email: email.trim(),
      password,
    });

    if (res.error) {
      const code = res.error.code;
      if (res.error.status === 403 || code === "EMAIL_NOT_VERIFIED") {
        await authClient.emailOtp.sendVerificationOtp({
          email: email.trim(),
          type: "email-verification",
        });
        router.push(`/verifikasi-otp?email=${encodeURIComponent(email.trim())}`);
        return;
      }

      setError(
        res.error.status === 429
          ? "Terlalu banyak percobaan. Coba lagi sebentar."
          : "Email atau kata sandi salah.",
      );
      setLoading(false);
      return;
    }

    router.push("/beranda");
  }

  return (
    <AuthShell
      title="Masuk"
      subtitle="Catat pengeluaran harian dan pantau anggaran bulan ini."
    >
      <Suspense fallback={null}><DeletionNotice /></Suspense>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Email
          </label>
          <input
            id="login-email"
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
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-[13px] font-medium text-text-secondary"
            >
              Kata sandi
            </label>
            <Link
              href="/lupa-kata-sandi"
              className="text-[12px] font-medium text-text-secondary underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Lupa kata sandi
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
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
          className="w-full min-h-[44px] rounded-full bg-accent text-[#111111] text-[14px] font-semibold px-4 disabled:opacity-60"
        >
          {loading ? <Pending>Memproses</Pending> : "Masuk"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[12px] text-text-secondary">atau</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton />

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        Belum punya akun?{" "}
        <Link
          href="/daftar"
          className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center font-medium text-text-primary underline underline-offset-4"
        >
          Daftar sekarang
        </Link>
      </p>
    </AuthShell>
  );
}
