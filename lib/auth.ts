import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";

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

        await sendEmail({
          to: email,
          subject: subjectMap[type],
          html: `<p>Kode OTP Anda adalah <strong>${otp}</strong>. Berlaku selama 10 menit dan jangan bagikan ke siapa pun.</p>`,
        });
      },
    }),
    nextCookies(),
  ],
});
