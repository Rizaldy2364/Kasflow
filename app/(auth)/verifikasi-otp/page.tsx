"use client";

import { Pending } from "@/components/motion";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Toast } from "@/components/motion";
import { AuthSkeleton } from "@/components/loading";
import { Suspense, useCallback, useEffect, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { authClient } from "@/lib/auth-client";

function OtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const res = await authClient.emailOtp.verifyEmail({
      email: email.trim(),
      otp: otp.trim(),
    });

    if (res.error) {
      const code = res.error.code;
      if (code === "OTP_EXPIRED") {
        setError("Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode baru.");
      } else if (code === "TOO_MANY_ATTEMPTS") {
        setError("Terlalu banyak percobaan salah. Minta kode OTP baru.");
      } else if (res.error.status === 429) {
        setError("Terlalu banyak permintaan. Coba lagi sebentar.");
      } else {
        setError("Kode OTP tidak sesuai.");
      }
      setLoading(false);
      return;
    }

    router.push("/beranda");
  }

  async function handleResend() {
    if (sending || cooldown > 0 || !email.trim()) return;
    setError(null);
    setNotice(null);

    setSending(true);
    const res = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "email-verification",
    }).catch(() => null);
    setSending(false);

    if (!res || res.error) {
      setError("Gagal mengirim ulang kode. Coba lagi sebentar.");
      return;
    }

    setCooldown(60);
    setNotice("Kode OTP baru telah dikirim ke email Anda.");
  }

  return (
    <AuthShell
      title="Verifikasi email"
      subtitle="Masukkan kode 6 digit yang dikirim ke email Anda. Berlaku 10 menit."
    >
      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label
            htmlFor="otp-email"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Email
          </label>
          <input
            id="otp-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-border bg-surface px-3.5 text-[14px] text-text-primary outline-none focus:border-text-primary"
          />
        </div>

        <div>
          <label
            htmlFor="otp-code"
            className="block text-[13px] font-medium text-text-secondary mb-1.5"
          >
            Kode OTP (6 digit)
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="w-full min-h-[44px] rounded-xl border border-border bg-surface px-3.5 font-display text-lg font-semibold tracking-widest text-text-primary outline-none focus:border-text-primary"
          />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}
        {notice && <Toast dismiss={dismiss}>{notice}</Toast>}

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="w-full min-h-[44px] rounded-full bg-accent text-[#111111] text-[14px] font-semibold px-4 disabled:opacity-60"
        >
          {loading ? <Pending>Memeriksa</Pending> : "Verifikasi"}
        </button>
      </form>

      <div className="mt-4 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={handleResend}
          disabled={sending || cooldown > 0}
          className="min-h-[44px] px-4 text-[13px] font-medium text-text-primary underline underline-offset-4 disabled:opacity-50 disabled:no-underline"
        >
          {sending ? <Pending>Mengirim</Pending> : cooldown > 0
            ? `Kirim ulang kode dalam ${cooldown} detik`
            : "Kirim ulang kode"}
        </button>

        <Link
          href="/login"
          className="min-h-[44px] inline-flex items-center text-[13px] text-text-secondary"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    </AuthShell>
  );
}

export default function VerifikasiOtpPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <OtpForm />
    </Suspense>
  );
}
