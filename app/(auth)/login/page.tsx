"use client";

import { Pending } from "@/components/motion";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AccountInput } from "@/components/account-input";
import { PasswordInput } from "@/components/password-input";
import { reveal } from "@/components/use-reveals";
import { AccountForm } from "@/components/auth-shell";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { authClient, sendVerificationCode, verificationUrl } from "@/lib/auth-client";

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
    }).catch(() => null);

    if (!res) {
      setError("Tidak dapat terhubung. Periksa koneksi Anda.");
      setLoading(false);
      return;
    }
    if (res.error) {
      const code = res.error.code;
      if (code === "EMAIL_NOT_VERIFIED") {
        const failure = await sendVerificationCode(email.trim());
        setLoading(false);
        if (failure) {
          setError(failure);
          return;
        }
        setPassword("");
        router.push(verificationUrl(email, "login"));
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
    <AccountForm
      title="Masuk"
      subtitle="Catat pengeluaran harian dan pantau anggaran bulan ini."
    >
      <Suspense fallback={null}><DeletionNotice /></Suspense>
      <form onSubmit={handleSubmit} className="account-fields space-y-4">
        <div ref={reveal} data-reveal="row">
          <label
            htmlFor="login-email"
            className="block text-[13px] font-medium text-text-secondary"
          >
            Email
          </label>
          <AccountInput
            id="login-email"
            type="email"
            required
            autoComplete="email"
            readOnly={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />
        </div>

        <div ref={reveal} data-reveal="row">
          <div className="flex items-center justify-between -my-1">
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
          />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}

        <button
          ref={reveal} data-reveal="row"
          type="submit"
          disabled={loading}
          className="mt-2 min-h-12 w-full rounded-full bg-accent text-black text-[15px] font-semibold px-4 disabled:opacity-60"
        >
          {loading ? <Pending>Memproses</Pending> : "Masuk"}
        </button>
      </form>

      <div className="my-3 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[12px] text-text-secondary">atau</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton />

      <p ref={reveal} data-reveal="row" className="mt-6 text-center text-sm text-text-secondary">
        Belum punya akun?{" "}
        <Link
          href="/daftar"
          className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center font-medium text-text-primary underline underline-offset-4"
        >
          Daftar sekarang
        </Link>
      </p>
    </AccountForm>
  );
}
