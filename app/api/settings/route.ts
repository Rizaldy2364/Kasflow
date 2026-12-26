import { eq } from "drizzle-orm";
import { z } from "zod";
import { settings } from "@/db/schema";
import { db, withTransaction } from "@/lib/db";
import { allocationOf, settingsPatchSchema, settingsSchema } from "@/lib/settings";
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
      const parsed = (request.method === "PATCH" ? settingsPatchSchema : settingsSchema).safeParse(body);
      if (!parsed.success) return error(parsed.error.issues[0].message);
      return await withTransaction(async tx => {
        const [previous] = await tx.select(fields).from(settings).where(owner).for("update");
        if (!previous) return error("Pengaturan tidak ditemukan.", 404);
        const next = settingsSchema.safeParse({ ...previous, ...parsed.data });
        if (!next.success) return error(next.error.issues[0].message);
        const [saved] = await tx.update(settings).set({
          ...parsed.data,
          ...(next.data.openingBalance !== previous.openingBalance && { openingAllocation: allocationOf(next.data) }),
        }).where(owner).returning(fields);
        return Response.json({ settings: saved }, { headers: { "Cache-Control": "private, no-store" } });
      });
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

export { PUT as PATCH };
