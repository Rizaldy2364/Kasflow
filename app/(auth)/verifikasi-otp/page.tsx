"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { AccountForm } from "@/components/auth-shell";
import { AuthSkeleton } from "@/components/loading";
import { Pending, Toast } from "@/components/motion";
import { reveal } from "@/components/use-reveals";
import { authClient, sendVerificationCode } from "@/lib/auth-client";

function OtpForm({ email, fromRegister }: { email: string; fromRegister: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [otp, setOtp] = useState("");
  const [caret, setCaret] = useState(0);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const [phase, setPhase] = useState<"ready" | "checking" | "rejected" | "accepted" | "sending">("ready");
  const busy = phase === "checking" || phase === "accepted" || phase === "sending";

  function updateCode(value: string) {
    if (busy) return;
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setOtp(digits);
    setCaret(digits.length);
    setPhase("ready");
    setError(null);
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (phase !== "accepted") return;
    const timer = setTimeout(() => router.replace("/beranda"), 920);
    return () => clearTimeout(timer);
  }, [phase, router]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (busy || otp.length !== 6 || !email) return;
    setError(null);
    setNotice(null);
    setPhase("checking");

    const res = await authClient.emailOtp.verifyEmail({ email, otp }).catch(() => null);
    if (res?.data?.status && res.data.token) {
      setPhase("accepted");
      return;
    }

    const code = res?.error?.code;
    if (code === "OTP_EXPIRED") {
      setError("Kode sudah kedaluwarsa. Minta kode baru.");
    } else if (code === "TOO_MANY_ATTEMPTS") {
      setError("Terlalu banyak percobaan salah. Minta kode baru.");
    } else if (res?.error?.status === 429) {
      setError("Terlalu banyak permintaan. Coba lagi sebentar.");
    } else if (code === "EMAIL_ALREADY_VERIFIED" || res?.data?.status) {
      setError("Email sudah terverifikasi. Silakan masuk.");
    } else if (code === "INVALID_OTP") {
      setError("Kode tidak sesuai. Periksa enam angka di email terbaru.");
    } else {
      setError("Kode belum bisa diperiksa. Periksa koneksi dan coba lagi.");
    }
    setPhase("rejected");
    input.current?.focus();
    input.current?.select();
  }

  async function handleResend() {
    if (busy || cooldown > 0 || !email) return;
    setError(null);
    setNotice(null);
    setPhase("sending");
    const failure = await sendVerificationCode(email);
    setPhase("ready");
    if (failure) {
      setError(failure);
      return;
    }

    setOtp("");
    setCaret(0);
    setCooldown(60);
    setNotice("Kode baru sudah dikirim. Gunakan email terbaru.");
    input.current?.focus();
  }

  return (
    <AccountForm
      title="Verifikasi email"
      subtitle={email ? "Masukkan kode 6 digit dari email Anda. Kode berlaku 10 menit." : "Alamat email tidak ditemukan. Kembali untuk meminta kode."}
    >
      {email && (
        <form onSubmit={handleVerify} className="space-y-4">
          <div ref={reveal} data-reveal="row" className="border-b border-control">
            <p className="text-[13px] font-medium text-text-secondary">Email tujuan</p>
            <p className="flex min-h-11 items-center break-all" dir="ltr">{email}</p>
          </div>

          <div ref={reveal} data-reveal="row">
            <label htmlFor="otp-code" className="mb-2 block text-[13px] font-medium text-text-secondary">
              Kode OTP (6 digit)
            </label>
            <div className="otp-strip" data-phase={phase}>
              <input
                ref={input}
                id="otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="\d{6}"
                required
                readOnly={busy}
                aria-invalid={phase === "rejected"}
                aria-describedby={error ? "otp-error" : undefined}
                className="absolute inset-0 z-10 size-full cursor-text text-base opacity-0"
                value={otp}
                onSelect={(event) => setCaret(event.currentTarget.selectionStart ?? 0)}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const index = Math.min(otp.length, 5, Math.floor((event.clientX - rect.left) * 6 / rect.width));
                  event.currentTarget.setSelectionRange(index, index + 1);
                }}
                onChange={(event) => updateCode(event.target.value)}
                onPaste={(event) => {
                  const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
                  if (pasted.length !== 6) return;
                  event.preventDefault();
                  updateCode(pasted);
                }}
              />
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} aria-hidden="true" className="otp-cell"
                  data-current={i === Math.min(caret, 5)}
                  style={{ "--digit": i } as CSSProperties}>
                  {otp[i] ? <span key={otp[i]}>{otp[i]}</span> : <span className="otp-dot" />}
                </span>
              ))}
              {phase === "accepted" && (
                <span className="otp-success" role="status">
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                  <span className="sr-only">Email berhasil diverifikasi. Membuka Beranda.</span>
                </span>
              )}
            </div>
          </div>

          {error && <p id="otp-error" role="alert" className="text-sm text-danger">{error}</p>}
          {notice && <Toast dismiss={dismiss}>{notice}</Toast>}
          <button ref={reveal} data-reveal="row" type="submit" disabled={busy || otp.length !== 6}
            className="mt-2 min-h-12 w-full rounded-full bg-accent px-4 text-[15px] font-semibold text-black disabled:opacity-60">
            {phase === "checking" ? <Pending>Memeriksa</Pending> : phase === "accepted" ? "Terverifikasi" : "Verifikasi"}
          </button>
        </form>
      )}

      <div ref={reveal} data-reveal="row" className="mt-4 flex flex-col items-center gap-2">
        {email && (
          <button type="button" onClick={handleResend} disabled={busy || cooldown > 0}
            className="min-h-11 px-4 text-sm font-medium underline underline-offset-4 disabled:text-text-secondary disabled:no-underline">
            {phase === "sending" ? <Pending>Mengirim</Pending> : cooldown > 0
              ? `Kirim ulang kode dalam ${cooldown} detik`
              : "Kirim ulang kode"}
          </button>
        )}
        <Link replace href={fromRegister ? "/daftar" : "/login"}
          className="inline-flex min-h-11 items-center text-sm text-text-secondary">
          {fromRegister ? "Kembali ke pendaftaran" : "Kembali ke halaman masuk"}
        </Link>
      </div>
    </AccountForm>
  );
}

function OtpDestination() {
  const params = useSearchParams();
  const email = params.get("email")?.trim().toLowerCase() ?? "";
  return <OtpForm key={params.toString()} email={email} fromRegister={params.get("asal") === "daftar"} />;
}

export default function VerifikasiOtpPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <OtpDestination />
    </Suspense>
  );
}
