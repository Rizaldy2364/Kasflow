import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export const DEFAULT_EMAIL_FROM =
  process.env.EMAIL_FROM || "onboarding@resend.dev";

export async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}) {
  if (!resend) {
    return { data: null, error: { message: "Pengirim email belum diatur.", statusCode: 503 } };
  }
  return resend.emails.send({
    from: params.from ?? DEFAULT_EMAIL_FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
}

export async function sendOtpEmail(message: { to: string; subject: string; html: string }) {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user && !pass) return sendEmail(message);
  if (!user || !pass) throw new Error("Pengaturan Gmail untuk OTP belum lengkap.");

  const { createTransport } = await import("nodemailer");
  const transport = createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  const result = await transport.sendMail({
    ...message,
    from: { name: "Kashflow", address: user },
    to: { address: message.to, name: "" },
  }).catch(() => null);
  if (!result?.accepted.length) throw new Error("Gmail gagal mengirim kode verifikasi.");
  return { data: { id: result.messageId }, error: null };
}
