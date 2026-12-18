import { and, eq, inArray, like, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { user, verification } from "@/db/schema";
import { matchesEmail } from "@/lib/account-email";
import { auth } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { guardDeletion } from "@/lib/deletion";
import { requireApiSession } from "@/lib/session";

const confirmation = z.strictObject({ email: z.string().trim().min(1) });

export async function DELETE(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const { id, email } = session.user;
  const denied = await guardDeletion(request, id, "account");
  if (denied) return denied;
  const body = confirmation.safeParse(await request.json().catch(() => null));
  if (!body.success || !matchesEmail(body.data.email, email)) {
    return Response.json({ error: "Email tidak sesuai dengan akun." }, { status: 400 });
  }
  try {
    const { authCookies } = await auth.$context;
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    for (const cookie of Object.values(authCookies)) {
      response.cookies.set(cookie.name, "", {
        path: cookie.attributes.path ?? "/", secure: cookie.attributes.secure,
        httpOnly: true, maxAge: 0, expires: new Date(0),
      });
    }
    await withTransaction(async tx => {
      // Foreign keys cascade to sessions, linked logins, settings, photos and all ledger rows.
      const [deleted] = await tx.delete(user).where(and(eq(user.id, id), eq(user.email, email))).returning({ id: user.id });
      if (!deleted) throw new Error("Akun sudah berubah.");
      // Better Auth stores OTP identifiers by email and reset tokens by user ID.
      const identifiers = ["email-verification", "sign-in", "forget-password"].map(type => type + "-otp-" + email.toLowerCase());
      await tx.delete(verification).where(or(
        inArray(verification.identifier, identifiers),
        and(like(verification.identifier, "reset-password:%"), eq(verification.value, id)),
        sql`starts_with(${verification.identifier}, ${"change-email-otp-" + id + ":"})`,
      ));
    });
    return response;
  } catch {
    return Response.json({ error: "Akun gagal dihapus." }, { status: 500 });
  }
}
