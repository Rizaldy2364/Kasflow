import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
if (!resendApiKey) {
  throw new Error("RESEND_API_KEY is not set");
}

export const resend = new Resend(resendApiKey);

export const DEFAULT_EMAIL_FROM =
  process.env.EMAIL_FROM || "onboarding@resend.dev";

export async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}) {
  return resend.emails.send({
    from: params.from ?? DEFAULT_EMAIL_FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
}
