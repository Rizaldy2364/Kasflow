import { eq } from "drizzle-orm";
import { z } from "zod";
import { settings } from "@/db/schema";
import { db } from "@/lib/db";
import { isValidTimezone } from "@/lib/seed-user";
import { requireApiSession } from "@/lib/session";

const noQuery = z.strictObject({});
const percentage = z.int("Persentase harus berupa bilangan bulat.")
  .nonnegative("Persentase tidak boleh negatif.");

const input = z.strictObject({
  openingBalance: z.int("Saldo awal harus berupa bilangan bulat rupiah dalam batas aman."),
  carryOver: z.boolean("Pilihan bawa sisa saldo harus bernilai true atau false."),
  pctNeeds: percentage,
  pctFun: percentage,
  pctSaving: percentage,
  timezone: z.string("Zona waktu wajib diisi.").refine(
    isValidTimezone, "Gunakan nama zona waktu IANA yang valid, misalnya Asia/Jakarta.",
  ),
}, { error: "Kirim hanya enam kolom pengaturan yang diizinkan." }).refine(
  ({ pctNeeds, pctFun, pctSaving }) => pctNeeds + pctFun + pctSaving === 100,
  "Total persentase kebutuhan, hiburan, dan tabungan harus tepat 100%.",
);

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
    if (save) {
      const body = await request.json().catch(() => undefined);
      if (body === undefined) return error("Format JSON tidak valid.");
      const parsed = input.safeParse(body);
      if (!parsed.success) return error(parsed.error.issues[0].message);
      [row] = await db.update(settings).set(parsed.data).where(owner).returning(fields);
    } else {
      [row] = await db.select(fields).from(settings).where(owner);
    }
    if (!row) return error("Pengaturan tidak ditemukan.", 404);
    return Response.json({ settings: row }, { headers: { "Cache-Control": "private, no-store" } });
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
