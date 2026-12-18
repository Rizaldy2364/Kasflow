import { eq } from "drizzle-orm";
import { z } from "zod";
import { settings } from "@/db/schema";
import { db } from "@/lib/db";
import { settingsSchema } from "@/lib/settings";
import { requireApiSession } from "@/lib/session";

const noQuery = z.strictObject({});

const fields = {
  openingBalance: settings.openingBalance,
  carryOver: settings.carryOver,
  pctNeeds: settings.pctNeeds,
  pctFun: settings.pctFun,
  pctSaving: settings.pctSaving,
  timezone: settings.timezone,
};

function error(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}

async function handleSettings(request: Request, save: boolean) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  if (!noQuery.safeParse(params).success) {
    return error("Pengaturan tidak menerima parameter URL.");
  }

  const owner = eq(settings.userId, session.user.id);
  try {
    let row;
    let lastBackupAt;
    if (save) {
      const body = await request.json().catch(() => undefined);
      if (body === undefined) return error("Format JSON tidak valid.");
      const parsed = settingsSchema.safeParse(body);
      if (!parsed.success) return error(parsed.error.issues[0].message);
      [row] = await db.update(settings).set(parsed.data).where(owner).returning(fields);
    } else {
      const [record] = await db.select({ ...fields, lastBackupAt: settings.lastBackupAt }).from(settings).where(owner);
      if (record) {
        const { lastBackupAt: timestamp, ...values } = record;
        lastBackupAt = timestamp;
        row = values;
      }
    }
    if (!row) return error("Pengaturan tidak ditemukan.", 404);
    return Response.json({ settings: row, lastBackupAt }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return error(save ? "Gagal menyimpan pengaturan." : "Gagal membaca pengaturan.", 500);
  }
}

export function GET(request: Request) {
  return handleSettings(request, false);
}

export function PUT(request: Request) {
  return handleSettings(request, true);
}
