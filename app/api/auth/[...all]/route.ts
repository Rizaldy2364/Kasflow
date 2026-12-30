import { toNextJsHandler } from "better-auth/next-js";
import { auth, verificationResult } from "@/lib/auth";

const handlers = toNextJsHandler(auth);
export const GET = handlers.GET;

export function POST(request: Request) {
  return verificationResult.run({}, async () => {
    const response = await handlers.POST(request);
    if (!response.ok) return response;

    const code = verificationResult.getStore()?.code;
    if (code === "EMAIL_REGISTERED") {
      return Response.json({ code, message: "Email sudah terdaftar. Silakan masuk." }, { status: 409 });
    }
    const signup = new URL(request.url).pathname.endsWith("/sign-up/email");
    if (code === "OTP_SEND_FAILED" || code === "OTP_TEST_SENDER" || (signup && code !== "OTP_SENT")) {
      return Response.json({
        code: code ?? "OTP_SEND_FAILED",
        message: "Kode verifikasi belum terkirim.",
      }, { status: 502 });
    }
    return response;
  });
}
