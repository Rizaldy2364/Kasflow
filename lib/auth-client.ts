import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
});

export function verificationUrl(email: string, asal: "daftar" | "login") {
  const params = new URLSearchParams({ email: email.trim().toLowerCase(), asal });
  return `/verifikasi-otp?${params}`;
}

export function deliveryError(code?: string) {
  return code === "OTP_TEST_SENDER"
    ? "Kode belum terkirim. Kashflow masih memakai pengirim uji yang hanya bisa mengirim ke email pemilik akun Resend."
    : "Kode belum terkirim. Silakan coba lagi nanti.";
}

export async function sendVerificationCode(email: string) {
  const result = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  }).catch(() => null);
  if (result?.data?.success) return null;
  if (result?.error?.status === 429) return "Terlalu banyak permintaan. Coba lagi sebentar.";
  return deliveryError(result?.error?.code);
}
