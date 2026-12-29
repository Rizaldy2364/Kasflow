"use client";

import { Pending } from "@/components/motion";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthSkeleton } from "@/components/loading";
import { Suspense, useState } from "react";
import { AccountInput } from "@/components/account-input";
import { PasswordInput } from "@/components/password-input";
import { reveal } from "@/components/use-reveals";
import { AccountForm } from "@/components/auth-shell";
import { authClient } from "@/lib/auth-client";

const NEUTRAL_RESET_MESSAGE =
  "Jika email terdaftar, link reset kata sandi telah dikirim dan berlaku selama 1 jam.";

function LupaKataSandiForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const res = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: "/lupa-kata-sandi",
    });

    if (res.error?.status === 429) {
      setError("Terlalu banyak permintaan. Coba lagi sebentar.");
      setLoading(false);
      return;
    }

    setMessage(NEUTRAL_RESET_MESSAGE);
    setLoading(false);
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setLoading(true);

    const res = await authClient.resetPassword({
      newPassword,
      token,
    });

    if (res.error) {
      setError("Link reset tidak valid atau sudah kedaluwarsa.");
      setLoading(false);
      return;
    }

    router.push("/login");
  }

  if (token) {
    return (
      <AccountForm
        title="Kata sandi baru"
        subtitle="Masukkan kata sandi baru untuk akun Anda."
      >
        <form onSubmit={handleResetPassword} className="account-fields space-y-4">
          <div ref={reveal} data-reveal="row">
            <label
              htmlFor="new-password"
              className="block text-[13px] font-medium text-text-secondary"
            >
              Kata sandi baru
            </label>
            <PasswordInput
              id="new-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          )}

          <button ref={reveal} data-reveal="row"
            type="submit"
            disabled={loading}
            className="mt-2 min-h-12 w-full rounded-full bg-accent px-4 text-[15px] font-semibold text-black disabled:opacity-60"
          >
            {loading ? <Pending>Menyimpan</Pending> : "Simpan kata sandi"}
          </button>
        </form>
      </AccountForm>
    );
  }

  return (
    <AccountForm
      title="Lupa kata sandi"
      subtitle="Masukkan email terdaftar untuk menerima link reset."
    >
      <form onSubmit={handleRequestReset} className="account-fields space-y-4">
        <div ref={reveal} data-reveal="row">
          <label
            htmlFor="reset-email"
            className="block text-[13px] font-medium text-text-secondary"
          >
            Email
          </label>
          <AccountInput
            id="reset-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-text-primary">
            {message}
          </p>
        )}

        <button ref={reveal} data-reveal="row"
          type="submit"
          disabled={loading}
          className="mt-2 min-h-12 w-full rounded-full bg-accent px-4 text-[15px] font-semibold text-black disabled:opacity-60"
        >
          {loading ? <Pending>Mengirim</Pending> : "Kirim link reset"}
        </button>
      </form>

      <p ref={reveal} data-reveal="row" className="mt-6 text-center text-sm text-text-secondary">
        <Link
          href="/login"
          className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center font-medium text-text-primary underline underline-offset-4"
        >
          Kembali ke halaman masuk
        </Link>
      </p>
    </AccountForm>
  );
}

export default function LupaKataSandiPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <LupaKataSandiForm />
    </Suspense>
  );
}
