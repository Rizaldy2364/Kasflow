"use client";

import { Pending } from "@/components/motion";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccountInput } from "@/components/account-input";
import { PasswordInput } from "@/components/password-input";
import { reveal } from "@/components/use-reveals";
import { AccountForm } from "@/components/auth-shell";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { authClient, deliveryError, verificationUrl } from "@/lib/auth-client";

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
        const code = res.error.code;
        if (code === "EMAIL_REGISTERED" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          setError("Email sudah terdaftar. Silakan masuk.");
        } else if (code === "OTP_TEST_SENDER" || code === "OTP_SEND_FAILED") {
          setError(`Akun sudah dibuat. ${deliveryError(code)} Masuk untuk meminta kode baru.`);
        } else if (res.error.status === 429) {
          setError("Terlalu banyak percobaan. Coba lagi sebentar.");
        } else {
          setError("Pendaftaran gagal. Periksa nama, email, dan kata sandi Anda.");
        }
        return;
      }

      setPassword("");
      router.push(verificationUrl(email, "daftar"));
    } catch {
      setError("Pendaftaran gagal. Periksa koneksi atau pengiriman email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AccountForm
      title="Buat akun"
      subtitle="Mulai catat pengeluaran harian dalam hitungan detik."
    >
      <form onSubmit={handleSubmit} className="account-fields space-y-4">
        <div ref={reveal} data-reveal="row">
          <label
            htmlFor="daftar-nama"
            className="block text-[13px] font-medium text-text-secondary"
          >
            Nama
          </label>
          <AccountInput
            id="daftar-nama"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama panggilan"
          />
        </div>

        <div ref={reveal} data-reveal="row">
          <label
            htmlFor="daftar-email"
            className="block text-[13px] font-medium text-text-secondary"
          >
            Email
          </label>
          <AccountInput
            id="daftar-email"
            type="email"
            required
            autoComplete="email"
            readOnly={loading}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="nama@email.com"
          />
        </div>

        <div ref={reveal} data-reveal="row">
          <label
            htmlFor="daftar-password"
            className="block text-[13px] font-medium text-text-secondary"
          >
            Kata sandi
          </label>
          <PasswordInput
            id="daftar-password"
            required
            minLength={8}
            autoComplete="new-password"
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
          ref={reveal} data-reveal="row"
          type="submit"
          disabled={loading}
          className="mt-2 min-h-12 w-full rounded-full bg-accent text-black text-[15px] font-semibold px-4 disabled:opacity-60"
        >
          {loading ? <Pending>Mendaftarkan</Pending> : "Daftar"}
        </button>
      </form>

      <div className="my-3 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[12px] text-text-secondary">atau</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton label="Daftar dengan Google" />

      <p ref={reveal} data-reveal="row" className="mt-6 text-center text-sm text-text-secondary">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center font-medium text-text-primary underline underline-offset-4"
        >
          Masuk
        </Link>
      </p>
    </AccountForm>
  );
}
