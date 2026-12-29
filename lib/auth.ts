import { AsyncLocalStorage } from "node:async_hooks";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { db } from "@/lib/db";
import { DEFAULT_EMAIL_FROM, sendEmail, sendOtpEmail } from "@/lib/email";
import { seedInitialUserData } from "@/lib/seed-user";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

// Better Auth can return 200 for duplicate sign-ups and failed email callbacks.
// Keep only the outcome, isolated to the request that triggered the callback.
export const verificationResult = new AsyncLocalStorage<{
  code?: "EMAIL_REGISTERED" | "OTP_SEND_FAILED" | "OTP_TEST_SENDER" | "OTP_SENT";
}>();

export const auth = betterAuth({
  appName: "Kashflow",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    async onExistingUserSignUp() {
      const result = verificationResult.getStore();
      if (result) result.code = "EMAIL_REGISTERED";
    },
    resetPasswordTokenExpiresIn: 3600,
    async sendResetPassword({ user, url }) {
      const { error } = await sendEmail({
        to: user.email,
        subject: "Reset Kata Sandi Kashflow",
        html: `<p>Buat kata sandi baru untuk akun Kashflow Anda. Tautan ini hanya bisa dipakai sekali dalam 1 jam.</p><p><a href="${url}">${url}</a></p>`,
      });
      if (error) throw new Error("Email provider rejected reset message");
    },
  },
  emailVerification: {
    autoSignInAfterVerification: true,
    async beforeEmailVerification(user) {
      if (user.emailVerified) {
        throw new APIError("BAD_REQUEST", { code: "EMAIL_ALREADY_VERIFIED", message: "Email sudah terverifikasi." });
      }
    },
  },
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : undefined,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
    customRules: {
      "/sign-up/email": { window: 60, max: 5 },
      "/sign-in/email": { window: 60, max: 5 },
      "/email-otp/*": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, ctx) => {
          const timezone = ctx?.headers?.get("x-timezone");
          await seedInitialUserData(user.id, timezone);
        },
      },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      storeOTP: "hashed",
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        const subjectMap = {
          "email-verification": "Kode Verifikasi Email Kashflow",
          "sign-in": "Kode Masuk Kashflow",
          "forget-password": "Kode Reset Kata Sandi Kashflow",
          "change-email": "Kode Ubah Email Kashflow",
        } as const;

        const result = type === "email-verification" ? verificationResult.getStore() : undefined;
        if (result) result.code = "OTP_SEND_FAILED";
        const { data, error } = await sendOtpEmail({
          to: email,
          subject: subjectMap[type],
          html: `<p>Kode OTP Kashflow Anda adalah <strong>${otp}</strong>. Kode ini berlaku selama 10 menit. Jangan bagikan kepada siapa pun.</p>`,
        });
        if (error || !data?.id) {
          if (result && error?.statusCode === 403 && DEFAULT_EMAIL_FROM.includes("@resend.dev")) {
            result.code = "OTP_TEST_SENDER";
          }
          throw new Error("Email provider rejected verification message");
        }
        if (result) result.code = "OTP_SENT";
      },
    }),
    nextCookies(),
  ],
});
