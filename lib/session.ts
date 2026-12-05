import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireApiSession() {
  const session = await getServerSession();
  if (!session || !session.user.emailVerified) {
    return {
      session: null,
      unauthorizedResponse: NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 },
      ),
    };
  }
  return { session, unauthorizedResponse: null };
}
