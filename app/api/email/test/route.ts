import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { requireApiSession } from "@/lib/session";

const sendTestEmailSchema = z.object({
  to: z.email(),
  subject: z.string().min(1).max(200).optional(),
  html: z.string().min(1).optional(),
});

export async function POST(request: Request) {
  const { unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const parsed = sendTestEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid email payload" },
      { status: 400 },
    );
  }

  const { data, error } = await sendEmail({
    from: "onboarding@resend.dev",
    to: parsed.data.to,
    subject: parsed.data.subject ?? "Uji Pengiriman Email CatatUang",
    html:
      parsed.data.html ??
      "<p>Pengiriman email melalui Resend dari CatatUang berhasil.</p>",
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, id: data?.id });
}
