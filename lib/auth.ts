import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { seedInitialUserData } from "@/lib/seed-user";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 3600,
    async sendResetPassword({ user, url }) {
      const { error } = await sendEmail({
        to: user.email,
        subject: "Reset Kata Sandi CatatUang",
        html: `<p>Klik tautan berikut untuk membuat kata sandi baru (berlaku 1 jam dan sekali pakai):</p><p><a href="${url}">${url}</a></p>`,
      });
      if (error) throw new Error("Email provider rejected reset message");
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
          "email-verification": "Kode Verifikasi Email CatatUang",
          "sign-in": "Kode Masuk CatatUang",
          "forget-password": "Kode Reset Kata Sandi CatatUang",
          "change-email": "Kode Ubah Email CatatUang",
        } as const;

        const { error } = await sendEmail({
          to: email,
          subject: subjectMap[type],
          html: `<p>Kode OTP Anda adalah <strong>${otp}</strong>. Berlaku selama 10 menit dan jangan bagikan ke siapa pun.</p>`,
        });
        if (error) throw new Error("Email provider rejected verification message");
      },
    }),
    nextCookies(),
  ],
});
